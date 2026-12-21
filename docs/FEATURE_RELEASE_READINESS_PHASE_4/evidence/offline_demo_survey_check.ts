import fs from 'fs';
import { checkFinalSubmission } from '/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder/server/src/lib/answer-validation.ts';
import { walkSurvey } from '/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder/server/src/lib/survey-flow.ts';
const s = JSON.parse(fs.readFileSync('/tmp/p4/demo_survey.json', 'utf8'));
const qs = s.questions;
const answerFor = (q: any): unknown => {
  switch (q.type) {
    case 'multipleChoice': case 'dropdown': return q.options?.[0]?.id ?? 'x';
    case 'checkboxes': return [q.options?.[0]?.id ?? 'x'];
    case 'likert5': case 'likert10': return '3';
    case 'matrix': return { kind: 'matrix', selections: Object.fromEntries((q.options||[]).map((o:any)=>[o.id,(q.matrixColumns?.[0]?.id)||'c'])) };
    case 'ranking': return { kind: 'ranking', orderedOptionIds: (q.options||[]).map((o:any)=>o.id) };
    case 'fileUpload': return { kind: 'fileUpload', files: [{ name: 'a.txt', type: 'text/plain', size: 1, lastModified: 0, dataUrl: 'data:text/plain;base64,QQ==' }] };
    case 'text': {
      switch (q.inputType) { case 'number': return String(q.minValue ?? 1); case 'email': return 'a@b.co'; case 'tel': return '+15551234567'; case 'url': return 'https://example.com'; case 'date': return '2026-01-15'; case 'time': return '14:30'; default: return 'hello world'; }
    }
    default: return 'x';
  }
};
const real = qs.filter((q:any)=>q.type!=='content' && q.type!=='hiddenField' && q.type!=='calculatedField');
console.log('types:', [...new Set(real.map((q:any)=>q.type+(q.inputType?':'+q.inputType:'')))].join(', '));
console.log('required:', real.filter((q:any)=>q.isRequired).length, 'of', real.length);
const answers = real.map((q:any)=>({questionId:q.id,value:answerFor(q)}));
const check = checkFinalSubmission(s, answers);
console.log('all answered -> ok:', check.ok, 'kept', check.answers.length, 'dropped', JSON.stringify(check.dropped), check.issues.slice(0,3));
const empty = checkFinalSubmission(s, []);
console.log('no answers -> ok:', empty.ok, 'issues', empty.issues.length, 'required count', real.filter((q:any)=>q.isRequired).length);
const w = walkSurvey(s, answers);
console.log('terminates:', !!w.termination);
