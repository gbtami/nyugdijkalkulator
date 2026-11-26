import {test} from 'node:test';
import assert from 'node:assert/strict';
import {minimumWage} from '../dist/historical.js';

// General statutory wage values, not sector-specific wage minima.
// See docs/MINIMUM-WAGE-EVIDENCE.md for primary provisions and scope.
for (const [year, value] of [
  [1997,17000], [1999,22500], [2000,25500], [2001,40000],
  [2002,50000], [2003,50000], [2004,53000], [2005,57000],
  [2006,62500], [2007,65500], [2008,69000], [2009,71500],
  [2010,73500], [2011,78000], [2012,93000], [2013,98000],
  [2014,101500], [2015,105000], [2016,111000], [2017,127500],
  [2018,138000], [2019,149000],
]) test(`general minimum wage ${year} — both year boundaries`,()=>{
  assert.equal(minimumWage(`${year}-01-01`),value);
  assert.equal(minimumWage(`${year}-12-31`),value);
});

test('1998 existing general value — provisional, original decree pending',()=>{
  assert.equal(minimumWage('1998-01-01'),19500);
  assert.equal(minimumWage('1998-12-31'),19500);
});

test('1995 and 1996 general changes apply in February, not March',()=>{
  assert.equal(minimumWage('1995-01-31'),10500);
  assert.equal(minimumWage('1995-02-01'),12200);
  assert.equal(minimumWage('1995-03-01'),12200);
  assert.equal(minimumWage('1996-01-31'),12200);
  assert.equal(minimumWage('1996-02-01'),14500);
});

test('July 2009 guaranteed wage minimum change does not affect ordinary minimum',()=>{
  assert.equal(minimumWage('2009-06-30'),71500);
  assert.equal(minimumWage('2009-07-01'),71500);
});
