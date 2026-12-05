import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {defaultPrint,kinds,makePuzzle,newGame,validate} from '../src/game.js';
import {buildKit,kitSections,visualLine} from '../src/pdf.js';

test('הדוגמה כוללת חמש קופסאות עם אפס מוביל',()=>{
  const game=newGame(true);
  assert.deepEqual(validate(game),[]);
  assert.equal(game.boxes.length,5);
  assert.equal(game.boxes[0].lock.code,'035');
  game.boxes[0].lock.allowed='123456789';
  assert.equal(validate(game).length,1);
});

test('כל התבניות משמרות את הקוד והציוד המתאים',()=>{
  for(const kind of kinds){
    const puzzle=makePuzzle('03517',kind);
    assert.match(puzzle.solution,/03517$/);
    assert.equal(puzzle.hints.length,3);
    assert.ok(puzzle.body);
  }
});

test('ערכת משתתפים מפרידה קודים ופתרונות מהמדריך',()=>{
  const game=newGame(true);
  const publicContent=JSON.stringify(kitSections(game,defaultPrint,false));
  const privateContent=JSON.stringify(kitSections(game,defaultPrint,true));
  assert.ok(!publicContent.includes('035'));
  assert.ok(!publicContent.includes('פתרון'));
  assert.ok(privateContent.includes('035'));
  assert.ok(privateContent.includes('חידה 2'));
  assert.match(visualLine('קוד: 035'),/^035/);
});

test('מופקים שני מסמכי PDF אמיתיים עם גופן עברי מוטמע',async()=>{
  const font=(await readFile('public/hebrew.ttf')).toString('base64');
  const game=newGame(true);
  for(const secret of [false,true]){
    const pdf=await buildKit(game,defaultPrint,secret,undefined,font);
    const bytes=pdf.output();
    assert.ok(bytes.startsWith('%PDF-'));
    assert.ok(bytes.includes('/FontFile2'));
    assert.ok(pdf.getNumberOfPages()>=6);
  }
});
