import { expect, test } from '@jest/globals';
import slugify from 'slugify';
import graveyard from '../graveyard.json';
import { ProductWithSlug, ProductType } from '../types/Product';
import { filterArchive, formatDate, formatLifespan, formatRetirementDate, getArchiveStats, getStatus, groupByCloseYear, lifespanMonths, sortArchive, toDate } from './archive';
const items = (graveyard as Omit<ProductWithSlug,'slug'>[]).map((item) => ({...item, slug: slugify(item.name, {lower:true})}));
test('searches by name',()=>{expect(filterArchive(items,'GPT', 'all','all').length).toBeGreaterThan(0)});
test('searches by description',()=>{expect(filterArchive(items,'dashboard', 'all','all').length).toBeGreaterThan(0)});
test('filters by type',()=>{expect(filterArchive(items,'', ProductType.MODEL,'all').every(i=>i.type===ProductType.MODEL)).toBe(true)});
test('filters retired versus scheduled',()=>{expect(filterArchive(items,'','all','scheduled').every(i=>getStatus(i)==='scheduled')).toBe(true)});
test('sorts by retirement date',()=>{const sorted=sortArchive(items,'recent'); expect(toDate(sorted[0].dateClose).getTime()).toBeGreaterThanOrEqual(toDate(sorted[1].dateClose).getTime())});
test('sorts by lifespan',()=>{const sorted=sortArchive(items,'shortest').map(lifespanMonths).filter(Number.isFinite); expect(sorted).toEqual([...sorted].sort((a,b)=>a-b))});
test('empty state logic can return zero matches',()=>{expect(filterArchive(items,'definitely absent phrase','all','all')).toHaveLength(0)});
test('formats lifespan',()=>{expect(formatLifespan({dateOpen:'2023-01-01',dateClose:'2025-03-01'})).toBe('2 years, 2 months')});

test('confirmed retirement without an exact date is retired in the archive', () => {
  const prism = items.find(item => item.name === 'OpenAI Prism')!;
  expect(prism.dateClose).toBeNull();
  expect(getStatus(prism, new Date('2026-12-27T00:00:00Z'))).toBe('retired');
  expect(formatRetirementDate(prism)).toBe('Exact date not confirmed');
  expect(formatLifespan(prism)).toBe('Unknown');
  expect(filterArchive([prism], '', 'all', 'retired')).toEqual([prism]);
  expect(filterArchive([prism], '', 'all', 'scheduled')).toEqual([]);
  expect(getArchiveStats([prism]).retired).toBe(1);
  expect(groupByCloseYear([prism]).Unknown).toEqual([prism]);
});

test('a missing date does not automatically mark an unconfirmed retirement as retired', () => {
  const pending = { ...items[0], dateClose: null, status: 'deprecated' as const };
  expect(getStatus(pending, new Date('2026-12-27T00:00:00Z'))).toBe('scheduled');
});

test('dated entries still follow their retirement date', () => {
  const dated = { ...items[0], status: 'killed' as const, dateClose: '2026-12-23' };
  expect(getStatus(dated, new Date('2026-12-22T23:59:59Z'))).toBe('scheduled');
  expect(getStatus(dated, new Date('2026-12-23T00:00:00Z'))).toBe('retired');
});

test('date-only values display on their recorded calendar day', () => {
  expect(formatDate('2026-12-23')).toBe('December 23, 2026');
  expect(formatDate('2026-01-27')).toBe('January 27, 2026');
});
