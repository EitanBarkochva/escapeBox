import {jsPDF} from 'jspdf';
import bidiFactory from 'bidi-js';
const bidi = bidiFactory();
let fontPromise;

/** Loads the embeddable Hebrew font as base64 for jsPDF. */
async function pdfFont() {
  const response = await fetch(import.meta.env.BASE_URL + 'hebrew.ttf');
  if (!response.ok) throw new Error('טעינת הגופן נכשלה');
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 8192) binary += String.fromCharCode(...bytes.subarray(index,index+8192));
  return btoa(binary);
}

/** Converts logical Hebrew and mixed-direction strings to visual glyph order. */
export function visualLine(text) {
  return bidi.getReorderedString(text,bidi.getEmbeddingLevels(text,'rtl'));
}

/** Transforms game data into a public kit or an explicitly secret organizer guide. */
export function kitSections(game, settings, secret) {
  const {boxes} = game;
  if (secret) {
    const contents = boxes.map(({lock}, index) => 'קופסה ' + (index + 1) + ' | קוד: ' + lock.code + ' | תכולה: ' + (index+1 < boxes.length ? 'חידה ' + (index + 2) + (game.structure==='מקונן'?' וקופסה '+(index+2):'') : 'מתנה וברכת סיום'));
    return [{title:'הכנה וציוד', lines:['ציוד: '+boxes.length+' קופסאות, מנעולים מספריים, מדפסת ודפים'+([...new Set(boxes.map(({puzzle})=>puzzle.required).filter(Boolean))].map(item=>' • '+item).join(''))+'.','הגישו את חידה 1 מחוץ לקופסאות. הגדירו כל מנעול לפי הרשימה ובדקו שהוא נפתח.',...contents,game.structure==='מקונן'?'הכינו מהקופסה הקטנה לגדולה ובדקו שכל קופסה נכנסת לזו שסביבה.':'סדרו את הקופסאות לפי המספרים.','לפני המשחק: פתרו את כל החידות, בדקו את האפסים המובילים, גזרו רמזים ותוויות לפי הצורך והכניסו את ההפתעה לקופסה האחרונה.']}, ...boxes.map(({puzzle},index)=>({title:'פתרון '+(index+1)+' — '+puzzle.title,lines:[puzzle.solution,...puzzle.hints.map((hint,i)=>'רמז '+(i+1)+' — '+hint)]}))];
  }
  const sections = [{title:game.title, lines:[game.name ? 'לכבוד '+game.name : game.event,game.story], image:game.image, cover:true}];
  boxes.forEach(({puzzle},index)=>sections.push({title:'חידה '+(index+1)+' — '+puzzle.title, lines:[puzzle.instructions], challenge:puzzle.body, key:puzzle.key, mirror:puzzle.kind==='כתב מראה', ordered:puzzle.kind==='כתב סתרים'&&!puzzle.custom, cut:puzzle.kind==='פאזל גזירה', personal:puzzle.kind==='התאמות אישיות', puzzle:true}));
  if (settings.hints) boxes.forEach(({puzzle},index)=>sections.push({title:'כרטיסי רמזים לגזירה • חידה '+(index+1), lines:puzzle.hints.slice(0,2).map((hint,i)=>'רמז '+(i+1)+' — '+hint), cut:true}));
  if (settings.labels) sections.push({title:'תוויות לקופסאות',lines:boxes.map((_,index)=>'קופסה '+(index+1)),cut:true});
  if (settings.certificate) sections.push({title:'תעודת הצלחה',lines:[game.ending]});
  else sections.push({title:'ברכת סיום',lines:[game.ending]});
  return sections;
}

/** Builds a paginated document with an embedded Hebrew font. */
export async function buildKit(game, settings, secret, onlyIndex, embeddedFont) {
  const doc = new jsPDF({format:settings.format,compress:true});
  const font = embeddedFont ?? await (fontPromise ||= pdfFont().catch(error => {fontPromise=null;throw error;}));
  doc.addFileToVFS('hebrew.ttf',font);
  doc.addFont('hebrew.ttf','Hebrew','normal');
  doc.setFont('Hebrew');
  doc.setProperties({title:secret?'מדריך סודי — '+game.title:game.title});
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin=14;
  const maxWidth=width-margin*2;

  /** Wraps one or more logical lines according to measured visual widths. */
  function wrap(text, available) {
    return text.split('\n').flatMap(paragraph=>{
      const words = paragraph.match(/\S{1,36}/gu) && paragraph.split(/\s+/).flatMap(word=>word.match(/.{1,36}/gu) || ['']);
      if (!words) return [''];
      const lines=[''];
      for (const word of words) {
        const previous=lines.at(-1);
        const next=previous ? previous+' '+word : word;
        if (previous && doc.getTextWidth(visualLine(next)) > available) lines.push(word);
        else lines[lines.length-1]=next;
      }
      return lines;
    });
  }

  /** Draws the page header and footer on each newly created sheet. */
  function page() {
    doc.setTextColor(...(settings.ink?[30,30,30]:[82,54,12]));
    doc.setDrawColor(...(settings.ink?[70,70,70]:[168,114,38]));
    doc.setFontSize(10);
    doc.text(visualLine(secret?'סוד הקופסה | למארגן בלבד':'סוד הקופסה | ערכת משתתפים'),width-margin,12,{align:'right'});
    doc.line(margin,15,width-margin,15);
    doc.text(String(doc.getNumberOfPages()),width/2,height-9,{align:'center'});
  }

  let sections=kitSections(game,settings,secret);
  if (onlyIndex !== undefined) sections=[sections.filter(item=>item.puzzle)[onlyIndex]];
  let y=25;
  let placed=0;
  let previousPuzzle=false;
  page();
  for (const section of sections) {
    const density=section.puzzle ? settings.cards : 1;
    if (placed && (!section.puzzle || !previousPuzzle || placed>=density)) {
      doc.addPage(); page(); y=25; placed=0;
    }
    const top=y;
    const textBlocks=[...section.lines,...(section.key?[section.key]:[])];
    const footer=height-17;
    /** Advances to a fresh sheet when the next block would cross the safe margin. */
    function fit(padding) {
      if (y+padding<=footer) return;
      const size=doc.getFontSize();
      const color=doc.getTextColor();
      doc.addPage();page();doc.setFontSize(size);doc.setTextColor(color);y=25;
    }
    doc.setFontSize(section.cover?25:section.puzzle && density===4?13:19);
    for (const line of wrap(section.title,maxWidth)) {
      fit(9); doc.text(visualLine(line),width-margin,y,{align:'right'}); y+=9;
    }
    if (section.image) {
      const image=doc.getImageProperties(section.image);
      const scale=Math.min(maxWidth/image.width,70/image.height);
      const imageWidth=image.width*scale;
      const imageHeight=image.height*scale;
      fit(imageHeight+8);doc.addImage(section.image,'JPEG',(width-imageWidth)/2,y,imageWidth,imageHeight);y+=imageHeight+8;
    }
    doc.setTextColor(26,28,32);
    doc.setFontSize(density===4?10:12);
    for(const block of textBlocks) {
      for (const line of wrap(block,maxWidth)) {
        fit(6); doc.text(visualLine(line),width-margin,y,{align:'right'}); y+=density===4?4.7:6;
      }
      if (section.cut) {
        fit(3);doc.setLineDashPattern([2,2],0);doc.line(margin,y,width-margin,y);doc.setLineDashPattern([],0);y+=7;
      } else y+=2;
    }
    if (section.challenge) {
      doc.setFontSize(density===4?11:17);
      for(const line of section.challenge.split('\n').flatMap(line=>section.personal?wrap(line,maxWidth):[line])) {
        const rendered=section.ordered || !/[א-ת]/.test(line) ? line : visualLine(line);
        const size=doc.getFontSize();
        const measured=doc.getTextWidth(rendered);
        if (measured>maxWidth) doc.setFontSize(size*maxWidth/measured);
        fit(8);
        if (section.mirror) {
          doc.saveGraphicsState();
          doc.setCurrentTransformationMatrix(new doc.Matrix(-1,0,0,1,width*doc.internal.scaleFactor,0));
          doc.text(line,width/2,y,{align:'center'});
          doc.restoreGraphicsState();
        } else doc.text(rendered,width/2,y,{align:'center'});
        if (section.cut) {doc.setLineDashPattern([2,2],0);doc.line(margin,y+2,width-margin,y+2);doc.setLineDashPattern([],0);}
        doc.setFontSize(size);
        y+=density===4?5.4:8;
      }
    }
    if (section.puzzle && density>1) {
      fit(1);doc.setLineDashPattern([2,2],0);doc.line(margin,y,width-margin,y);doc.setLineDashPattern([],0);
      y=Math.max(y+9,top+(height-40)/density);
    }
    placed++;previousPuzzle=Boolean(section.puzzle);
  }
  return doc;
}

/** Downloads a PDF after building the requested kit. */
export async function exportKit(game, settings, secret, onlyIndex) {
  const doc = await buildKit(game,settings,secret,onlyIndex);
  doc.save(secret?'מדריך-סודי.pdf':onlyIndex!==undefined?'חידה-'+(onlyIndex+1)+'.pdf':'ערכת-משתתפים.pdf');
}

