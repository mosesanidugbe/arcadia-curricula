import { z } from "zod";

const id = z.string().min(1).max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/,"Use a lowercase kebab-case identifier.");
const title = z.string().trim().min(1).max(120);
const prose = z.string().trim().min(1).max(4000);
const shortText = z.string().trim().min(1).max(400);
const variants = z.array(shortText).min(1).max(12);
const exerciseBase = z.object({
  id, objectiveId:id, prompt:prose, explanation:prose, hint:prose.optional(),
  code:prose.optional(), retries:z.number().int().min(0).max(4).optional(),
});
const exerciseSchema = z.discriminatedUnion("type",[
  exerciseBase.extend({type:z.literal("choice"), choices:z.array(shortText).min(2).max(10), answer:shortText}).strict(),
  exerciseBase.extend({type:z.literal("multi"), choices:z.array(shortText).min(2).max(10), answer:variants}).strict(),
  exerciseBase.extend({type:z.literal("boolean"), answer:z.boolean()}).strict(),
  exerciseBase.extend({type:z.enum(["fill","output","short","recall"]), answer:variants}).strict(),
  exerciseBase.extend({type:z.literal("match"), pairs:z.array(z.object({left:shortText,right:shortText}).strict()).min(2).max(6)}).strict(),
  exerciseBase.extend({type:z.literal("practical"), checklist:z.array(shortText).min(1).max(10)}).strict(),
]);
const flashcardSchema=z.object({
  id,objectiveId:id,front:prose,back:prose,
  mode:z.enum(["typed","self"]).optional(),
  answers:z.array(z.string().min(1).max(400).refine(s=>s.trim().length>0)).min(1).max(12).optional(),
  normalization:z.enum(["text","exact"]).optional(),
  typoTolerance:z.boolean().optional(),
  explanation:prose.optional(),
}).strict();
const lessonSchema=z.object({
  id,title,description:prose,minutes:z.number().int().min(1).max(240),
  kind:z.enum(["lesson","exam","assignment","placement"]),
  prerequisites:z.array(id).max(150),passPercent:z.number().int().min(1).max(100),
  objectives:z.array(z.object({id,title}).strict()).min(1).max(25),
  blocks:z.array(z.object({type:z.enum(["text","code","callout"]),text:prose}).strict()).min(1).max(40),
  exercises:z.array(exerciseSchema).min(1).max(50),flashcards:z.array(flashcardSchema).max(30),
}).strict();
const chapterSchema=z.object({id,title,description:prose,lessons:z.array(lessonSchema).min(1).max(100)}).strict();
const programmeSchema=z.object({id,title,description:prose,chapters:z.array(chapterSchema).min(1).max(32)}).strict();
const schoolSchema=z.object({id,title,programmes:z.array(programmeSchema).min(1).max(24)}).strict();
const packageSchema=z.object({
  format:z.literal("arcadia.curriculum"),schemaVersion:z.literal(1),
  id,version:z.number().int().min(1).max(1000000),title,schools:z.array(schoolSchema).min(1).max(12),
}).strict();

export type Exercise=z.infer<typeof exerciseSchema>;
export type Lesson=z.infer<typeof lessonSchema>;
export type Flashcard=z.infer<typeof flashcardSchema>;
export type Curriculum=z.infer<typeof packageSchema>;
export function flatten(pack:Curriculum){
  return pack.schools.flatMap(school=>school.programmes.flatMap(programme=>
    programme.chapters.flatMap(chapter=>chapter.lessons.map(lesson=>({school,programme,chapter,lesson})))));
}

function requireRule(condition:unknown, message:string):asserts condition{
  if(!condition)throw new Error(message);
}
const distinct=(list:readonly string[])=>new Set(list).size===list.length;
export function parseCurriculum(value:unknown):Curriculum{
  const result=packageSchema.safeParse(value);
  if(!result.success){
    const issue=result.error.issues[0];
    throw new Error(`Invalid curriculum at ${issue?.path.join(".")||"package root"}: ${issue?.message||"incorrect format"}`);
  }
  const pack=result.data;
  const entries=flatten(pack);
  requireRule(entries.length<=240,"A curriculum package can have at most 240 lessons.");
  const definitions=new Set<string>();
  const objectives=new Set<string>();
  const add=(key:string)=>{
    requireRule(!definitions.has(key),`Duplicate identifier: ${key}.`);
    definitions.add(key);
  };
  for(const school of pack.schools){
    add(school.id);
    for(const programme of school.programmes){
      add(programme.id);
      for(const chapter of programme.chapters)add(chapter.id);
    }
  }
  const byId=new Map(entries.map(({lesson})=>[lesson.id,lesson]));
  for(const {lesson} of entries){
    add(lesson.id);
    requireRule(distinct(lesson.prerequisites),`Repeated prerequisite on ${lesson.id}.`);
    if(lesson.kind==="assignment"){
      requireRule(lesson.exercises.some(e=>e.type==="practical"),`Assignment ${lesson.id} must include a manual checklist.`);
    } else {
      requireRule(!lesson.exercises.some(e=>e.type==="practical"),`Use manual checklists only in assignments: ${lesson.id}.`);
    }
    for(const objective of lesson.objectives){add(objective.id);objectives.add(objective.id);}
    for(const exercise of lesson.exercises)add(exercise.id);
    for(const card of lesson.flashcards)add(card.id);
  }
  for(const {lesson} of entries){
    for(const dependency of lesson.prerequisites){
      const parent=byId.get(dependency);
      requireRule(parent,`Unknown prerequisite ${dependency} for ${lesson.id}.`);
      requireRule(parent.kind!=="placement",`Optional placement cannot gate ${lesson.id}.`);
    }
    for(const element of [...lesson.exercises,...lesson.flashcards])
      requireRule(objectives.has(element.objectiveId),`Unknown objective ${element.objectiveId} on ${element.id}.`);
    for(const card of lesson.flashcards){
      requireRule(card.mode!=="typed"||Boolean(card.answers?.length),`Typed card ${card.id} needs accepted answers.`);
      requireRule(card.mode!=="self"||!card.answers,`Self-rated card ${card.id} must not include accepted answers.`);
      requireRule(!card.answers||distinct(card.answers),`Repeated accepted answer on ${card.id}.`);
      requireRule(!card.typoTolerance||(Boolean(card.answers?.length)&&card.normalization==="text"),`Typo tolerance requires text answers on ${card.id}.`);
    }
    for(const exercise of lesson.exercises){
      if(exercise.type==="choice"||exercise.type==="multi"){
        const answers=exercise.type==="choice"?[exercise.answer]:exercise.answer;
        requireRule(distinct(exercise.choices)&&distinct(answers)&&answers.every(answer=>exercise.choices.includes(answer)),`Invalid choices or answer for ${exercise.id}.`);
      }
      if(exercise.type==="match"){
        requireRule(distinct(exercise.pairs.map(p=>p.left))&&distinct(exercise.pairs.map(p=>p.right)),`Matching labels must be distinct on each side: ${exercise.id}.`);
      }
      if(exercise.type==="practical")requireRule(distinct(exercise.checklist),`Repeated checklist item in ${exercise.id}.`);
    }
  }
  const visited=new Set<string>(), visiting=new Set<string>();
  function visit(lesson:Lesson){
    if(visited.has(lesson.id))return;
    requireRule(!visiting.has(lesson.id),`Cyclic prerequisite at ${lesson.id}.`);
    visiting.add(lesson.id);
    for(const key of lesson.prerequisites){const parent=byId.get(key);if(parent)visit(parent);}
    visiting.delete(lesson.id);visited.add(lesson.id);
  }
  for(const {lesson} of entries)visit(lesson);
  return pack;
}
