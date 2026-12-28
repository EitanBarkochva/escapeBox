/** Personal question templates; stable IDs prevent collisions across event changes. */
const common=[['hobby','מה התחביב האהוב עליך?'],['food','איזה מאכל הכי אהוב עליך?'],['memory','ספרו על זיכרון שמח שתרצו לשלב במשחק.'],['dream','מהו החלום או היעד שלך לעתיד?'],['place','מהו המקום האהוב עליך?']];
const byEvent={
 'יום הולדת':[['game','מהו המשחק האהוב עליך?'],['animal','מהי החיה האהובה עליך?'],['sport','איזה ספורט אהוב עליך?'],['color','מהו הצבע האהוב עליך?'],['talent','במה את/ה מוכשר/ת?']],
 'בר מצווה':[['sport','איזה ספורט אהוב עליך?'],['talent','מה הכישרון שלך?'],['value','איזה ערך חשוב לך?'],['family','איזו חוויה משפחתית זכורה לך?'],['challenge','מה היית רוצה ללמוד או להגשים?']],
 'בת מצווה':[['sport','איזה ספורט אהוב עליך?'],['talent','מה הכישרון שלך?'],['value','איזה ערך חשוב לך?'],['family','איזו חוויה משפחתית זכורה לך?'],['challenge','מה היית רוצה ללמוד או להגשים?']],
 'יום נישואין':[['meeting','היכן הכרתם?'],['outing','מה הבילוי המשותף האהוב עליכם?'],['trip','איזה טיול זכור לכם במיוחד?'],['funny','איזה רגע מצחיק תרצו לשתף?'],['tradition','איזו מסורת משותפת יש לכם?']],
 'אירוע משפחתי':[['tradition','איזו מסורת משפחתית אהובה עליכם?'],['trip','איזה טיול משפחתי זכור לכם?'],['funny','איזו חוויה מצחיקה תרצו לשתף?']],
 'גיבוש':[['group','מה מיוחד בקבוצה?'],['activity','איזו פעילות משותפת אהובה עליכם?'],['achievement','באיזה הישג אתם גאים?'],['funny','איזה רגע משותף הצחיק אתכם?']],
 'אירוע אחר':[['purpose','מה מציינים באירוע?'],['activity','איזו פעילות אהובה על החוגג?']]
};
/** Creates the questionnaire for an event, preserving stable IDs. */
export function questionsFor(event){
 const rows=[...(byEvent[event]||byEvent['אירוע אחר']),...common];
 return rows.map(([id,prompt])=>({id,prompt}));
}
/** Returns a clean answer map for the active questionnaire only. */
export function activeAnswers(questions,answers={}){
 return Object.fromEntries(questions.filter(q=>typeof answers[q.id]==='string'&&answers[q.id].trim()).map(q=>[q.id,answers[q.id].trim().slice(0,250)]));
}
/** Converts explicitly approved answers to self-contained question/answer pairs. */
export function approvedFacts(game){
 const qs=game.questions||questionsFor(game.event),answers=activeAnswers(qs,game.answers);
 return qs.filter(q=>game.approvedAnswerIds?.includes(q.id)&&answers[q.id]).map(q=>({question:q.prompt,answer:answers[q.id]}));
}
/** Creates a new answer map without mutating previous state. */
export function setAnswer(answers,id,value){return {...answers,[id]:String(value).slice(0,250)};}
