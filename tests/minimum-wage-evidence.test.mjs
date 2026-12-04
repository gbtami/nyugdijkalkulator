import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minimumWage } from '../dist/historical.js';

// General statutory wage values, not sector-specific wage minima.
// See docs/MINIMUM-WAGE-EVIDENCE.md for primary provisions and scope.
for (const [year, value] of [
    [1997, 17000],
    [1999, 22500],
    [2000, 25500],
    [2001, 40000],
    [2002, 50000],
    [2003, 50000],
    [2004, 53000],
    [2005, 57000],
    [2006, 62500],
    [2007, 65500],
    [2008, 69000],
    [2009, 71500],
    [2010, 73500],
    [2011, 78000],
    [2012, 93000],
    [2013, 98000],
    [2014, 101500],
    [2015, 105000],
    [2016, 111000],
    [2017, 127500],
    [2018, 138000],
    [2019, 149000],
])
    test(`general minimum wage ${year} — both year boundaries`, () => {
        assert.equal(minimumWage(`${year}-01-01`), value);
        assert.equal(minimumWage(`${year}-12-31`), value);
    });

test('1998 general minimum wage — 223/1997 §§2(1),3(1)–(2)', () => {
    assert.equal(minimumWage('1997-12-31'), 17000);
    assert.equal(minimumWage('1998-01-01'), 19500);
    assert.equal(minimumWage('1998-02-28'), 19500);
    assert.equal(minimumWage('1998-03-01'), 19500);
    assert.equal(minimumWage('1998-12-31'), 19500);
});

test('1995 and 1996 general changes apply in February, not March', () => {
    assert.equal(minimumWage('1995-01-31'), 10500);
    assert.equal(minimumWage('1995-02-01'), 12200);
    assert.equal(minimumWage('1995-03-01'), 12200);
    assert.equal(minimumWage('1996-01-31'), 12200);
    assert.equal(minimumWage('1996-02-01'), 14500);
});

test('July 2009 guaranteed wage minimum change does not affect ordinary minimum', () => {
    assert.equal(minimumWage('2009-06-30'), 71500);
    assert.equal(minimumWage('2009-07-01'), 71500);
});

// Phase 75: compatibility checkpoints for the early general table.
// Direct rate/start evidence is not an audit of every applicable exception.
test('1988 initial minimum wage — provisional original pending', () => {
    assert.equal(minimumWage('1988-01-01'), 3000);
    assert.equal(minimumWage('1988-12-31'), 3000);
});
for (const [before, start, previous, value, evidence] of [
    ['1989-02-28', '1989-03-01', 3000, 3700, 'provisional'],
    ['1989-09-30', '1989-10-01', 3700, 4000, 'provisional'],
    ['1990-01-31', '1990-02-01', 4000, 4800, 'partial evidence; AB retroactivity'],
    ['1990-08-31', '1990-09-01', 4800, 5600, 'direct earnings-month rule; AB retroactivity'],
    ['1990-11-30', '1990-12-01', 5600, 5800, 'direct earnings-month rule; AB retroactivity'],
    ['1991-03-31', '1991-04-01', 5800, 7000, 'direct general start; 3/1991 MüM'],
    ['1991-12-31', '1992-01-01', 7000, 8000, 'direct general start'],
    ['1993-01-31', '1993-02-01', 8000, 9000, 'direct general start'],
    ['1994-01-31', '1994-02-01', 9000, 10500, 'direct general start'],
])
    test(`early minimum wage ${start} — ${evidence}`, () => {
        assert.equal(minimumWage(before), previous);
        assert.equal(minimumWage(start), value);
    });
