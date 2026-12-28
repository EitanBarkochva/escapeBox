import test from 'node:test';
import assert from 'node:assert/strict';
import {questionsFor,approvedFacts,activeAnswers,setAnswer} from './questionnaire.js';
import {newGame,generateGame,makePuzzle,puzzleKinds,validate} from './game.js';
test('event templates have unique IDs and differ by event',()=>{
 const birthday=questionsFor('יום הולדת'),anniversary=questionsFor('יום נישואין');
 assert.equal(new Set(birthday.map(q=>q.id)).size,birthday.length);
 assert.ok(birthday.some(q=>q.id==='sport'));assert.ok(anniversary.some(q=>q.id==='meeting'));
});
test('only approved, current, nonempty answers are used',()=>{
 const game={event:'יום הולדת',answers:{hobby:' כדורסל ',food:'פיצה',meeting:'private',color:' '},approvedAnswerIds:['hobby','meeting','color']};
 assert.deepEqual(approvedFacts(game).map(f=>f.answer),['כדורסל']);
 assert.equal(activeAnswers(questionsFor(game.event),game.answers).meeting,undefined);
 assert.equal(setAnswer({},'hobby','x'.repeat(400)).hobby.length,250);
});
test('personal puzzle preserves fixed lock code and uses approved facts only',()=>{
 const game=newGame();game.answers={hobby:'כדורסל',food:'פיצה',dream:'secret'};game.approvedAnswerIds=['hobby','food'];game.selectedKinds=['התאמות אישיות'];game.boxes[0].lock.code='035';
 const generated=generateGame(game),puzzle=generated.boxes[0].puzzle;
 assert.equal(puzzle.kind,'התאמות אישיות');assert.match(puzzle.solution,/035/);assert.doesNotMatch(puzzle.body,/secret/);
 const correct=['כדורסל','פיצה','כדורסל'];
 const actual=puzzle.body.split('\n\n').map((row,i)=>{const options=row.split('\n')[1].split(' | ');const option=options.find(o=>o.endsWith(correct[i]));return option.match(/\[(\d)\]/)[1];}).join('');
 assert.equal(actual,'035');assert.deepEqual(validate(generated),[]);
});
test('fallback does not offer unavailable personal template',()=>{
 const game=newGame();game.selectedKinds=['התאמות אישיות'];assert.ok(!puzzleKinds(game).includes('התאמות אישיות'));assert.equal(makePuzzle('035','התאמות אישיות').kind,'כתב סתרים');
});
