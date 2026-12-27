import { expect } from '@playwright/test';
import { describe, test } from '@jest/globals';
import moment from 'moment';
import slugify from 'slugify';

import { Product, ProductType } from './types/Product';

import graveyard from './graveyard.json';
const data = graveyard as Product[];

slugify.extend({
  '+': 'plus',
  '@': 'at',
});

describe('graveyard.json', () => {
  test('All values are complete', () => {
    data.forEach((product: Product) => {
      expect(product.dateClose).not.toBeUndefined();
      expect(product.dateOpen).not.toBeUndefined();
      expect(product.description).not.toBeNull();
      expect(product.link).not.toBeNull();
      expect(product.name).not.toBeNull();
      expect(product.type).not.toBeNull();
    });
  });

  test('Only allowed categories', () => {
    data.forEach((product: Product) => {
      expect(Object.values(ProductType).includes(product.type)).toBe(true);
    });
  });

  test('Unique product names', () => {
    const slugs = data.map((product: Product) => slugify(product.name, { lower: true }));
    const slugSet = new Set(slugs);
    expect(slugSet.size).toBe(data.length);
  });

  describe('Dates', () => {
    test('Formatted correctly (yyyy-mm-dd)', () => {
      data.forEach((product: Product) => {
        for (const date of [product.dateOpen, product.dateClose]) {
          if (date !== null) expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        }
      });
    });

    test('Dates are valid', () => {
      data.forEach((product: Product) => {
        for (const date of [product.dateOpen, product.dateClose]) {
          if (date !== null) expect(moment(date, 'YYYY-MM-DD', true).isValid()).toBe(true);
        }
      });
    });

    test('`dateClose` is after `dateOpen`', () => {
      data.forEach((product: Product) => {
        if (product.dateClose && product.dateOpen) {
          expect(moment(product.dateClose).isAfter(moment(product.dateOpen))).toBe(true);
        }
      });
    });
  });
});
