/**
 * Guna Marksheet copy (PAID view only). Hinglish, Roman script, report-card remarks as two-line couplets.
 * The marks come from the engine (guna_milan.kootas); this file only names the subjects, explains them plainly and
 * picks a teacher's remark by band, seeded by check id + subject so two friends never share the sheet.
 * Varna's labels are never shown (CLAUDE.md 6). Nadi's Vata/Pitta/Kapha labels are skipped (health-flavoured).
 * No caste/religion/body/appearance jokes, no health/money/marriage outcome claims (CLAUDE.md 6–7).
 */
import { pickSeeded, type Couplet } from "./pair-receipt";

export const SUBJECTS: Record<string, { subject: string; sanskrit: string; plain: string }> = {
  varna: { subject: "Work Ethic", sanskrit: "Varna", plain: "How your approaches to duty and effort line up." },
  vashya: { subject: "Who Leads", sanskrit: "Vashya", plain: "Who pulls, who follows, and whether both are fine with it." },
  tara: { subject: "Luck & Timing", sanskrit: "Tara", plain: "Counted from one birth star to the other: does the timing favour you?" },
  yoni: { subject: "Instincts", sanskrit: "Yoni", plain: "Your two Moon animals and how naturally their instincts get along." },
  graha_maitri: { subject: "Mind Match", sanskrit: "Graha Maitri", plain: "Whether the lords of your Moon signs are friends: how easily you think alike." },
  gana: { subject: "Temperament", sanskrit: "Gana", plain: "Deva (soft-hearted), Manushya (practical) or Rakshasa (fierce, not evil): how your tempers mix." },
  bhakoot: { subject: "Life Direction", sanskrit: "Bhakoot", plain: "How far apart your Moon signs sit: whether your plans pull the same way." },
  nadi: { subject: "Energy Type", sanskrit: "Nadi", plain: "Which of three energy groups each Moon falls in. Traditional checks want them different." },
};
export const SUBJECT_ORDER = ["varna", "vashya", "tara", "yoni", "graha_maitri", "gana", "bhakoot", "nadi"] as const;

export type Band = "full" | "good" | "half" | "zero";
export const bandOf = (score: number, max: number): Band => {
  const r = max ? score / max : 0;
  return r >= 0.99 ? "full" : r >= 0.6 ? "good" : r > 0 ? "half" : "zero";
};

/** Teacher's remarks, ≥20 per band. {s} = subject name. Two lines: setup → turn. */
const REMARKS: Record<Band, Couplet[]> = {
  full: [
    ["{s}: poore number.", "Class topper. Ghamand mat karna."],
    ["{s} mein full marks.", "Teacher ne star bhi lagaya."],
    ["Poore number, {s} mein.", "Parents-teacher meeting skip kar sakte ho."],
    ["{s}: distinction.", "Is subject ki tuition band karo."],
    ["{s} mein ek bhi number nahi kata.", "Copy check karne wale bhi shocked."],
    ["{s}: hundred percent.", "Framing karwa lo, deewar pe lagao."],
    ["Full marks in {s}.", "Bas isi subject ka attitude baaki mein bhi laao."],
    ["{s}: topper material.", "Baaki subjects isse jealous hain."],
    ["{s} mein perfect score.", "Board exam mein bhi aisa hi chahiye tha."],
    ["{s}: koi galti nahi.", "Red pen ki zaroorat hi nahi padi."],
    ["{s} mein poora dhamaal.", "Yeh subject aapka comfort zone hai."],
    ["{s}: outstanding.", "Isko apni strength samjho, excuse nahi."],
    ["{s} mein full house.", "Reunion mein isi ka zikr hoga."],
    ["Max marks, {s}.", "Is chapter ko revise karne ki zaroorat nahi."],
    ["{s}: gold medal.", "Podium pe dono saath khade ho."],
    ["{s} mein sab sahi.", "Itna sahi ki thoda suspicious lagta hai."],
    ["{s}: excellent.", "Is subject mein aap dono ek doosre ke notes chura sakte ho."],
    ["{s} mein poore number.", "Yahi woh subject hai jahan fight nahi hoti."],
    ["{s}: perfect.", "Isse protect karo, yeh aapki safe seat hai."],
    ["{s}: top of the class.", "Merit list mein naam pakka."],
    ["Full marks, {s} mein.", "Teacher ne remark likha: 'keep it up, dono'."],
  ],
  good: [
    ["{s}: achhe number.", "Thoda aur padhte toh topper hote."],
    ["{s} mein first division.", "Bas last question chhod diya."],
    ["{s}: solid.", "Zyada haan, kam naa."],
    ["{s} mein badhiya.", "Tuition ki zaroorat nahi, bas attention."],
    ["{s}: well done.", "Ek-do silly mistakes, warna perfect."],
    ["{s} mein strong.", "Is subject pe bharosa kar sakte ho."],
    ["{s}: good work.", "Margin mein smiley bhi bana hai."],
    ["Achha score in {s}.", "Bas ghamand se door rehna."],
    ["{s}: above average.", "Group project mein yeh subject aap sambhaloge."],
    ["{s} mein pass, comfortably.", "Supplementary ka koi scene nahi."],
    ["{s}: theek-thaak se zyada.", "Mummy bhi khush, papa bhi."],
    ["{s} mein achhi pakad.", "Bas kabhi-kabhi homework bhool jaate ho."],
    ["{s}: B-plus energy.", "A ke liye thodi si mehnat."],
    ["{s}: zyada sahi, kam galat.", "Yeh wala chapter aapke favour mein hai."],
    ["{s} mein good marks.", "Exam hall mein ek doosre ko dekh ke smile."],
    ["{s}: steady.", "Shor nahi, kaam poora."],
    ["Number achhe aaye {s} mein.", "Revision ek baar aur, bas."],
    ["{s}: impressive.", "Teacher ne 'good' do baar likha."],
    ["{s} mein strong performance.", "Ek-aadh negotiation chalega."],
    ["{s}: mostly sorted.", "Jo bacha hai, woh baat karke ho jaayega."],
    ["{s} mein thik se zyada.", "Is subject se dosti rakho."],
  ],
  half: [
    ["{s}: aadhe number.", "Mehnat se kaam chalega. Shortcut se nahi."],
    ["{s} mein pass, bas.", "Next term mein dhyaan dena."],
    ["{s}: aadha glass bhara.", "Aadha aap dono ko bharna hai."],
    ["{s} mein average.", "Average bhi pass hota hai, yaad rakhna."],
    ["{s}: half-half.", "Ek bole haan, doosra bole dekhte hain."],
    ["{s}: improvement possible.", "Parent-teacher meeting mein yahi topic."],
    ["{s} mein thodi kami.", "Kami hai, crisis nahi."],
    ["{s}: theek-thaak.", "Zyada umeed mat rakho, kam bhi mat."],
    ["{s}: needs work.", "Work kar loge, yeh confidence hai."],
    ["{s} mein beech ka number.", "Na topper, na backbencher."],
    ["{s}: pass with grace.", "Grace bhi aap dono ki hi hai."],
    ["{s} mein aadha score.", "Doosra aadha baat karke kamaate hain."],
    ["{s}: could do better.", "Har report card ka sabse famous remark."],
    ["{s}: mixed result.", "Kuch answer sahi, kuch creative."],
    ["{s} mein middle bench.", "Wahan se bhi log topper bane hain."],
    ["{s}: borderline.", "Yeh wala chapter dhyaan se padhna."],
    ["{s} mein half marks.", "Matlab dono ne apna-apna aadha diya."],
    ["{s}: okay-okay.", "Okay se achha banana aapke haath mein."],
    ["{s}: thoda sa adjust.", "Adjustment hi toh asli syllabus hai."],
    ["{s} mein aadhi baat bani.", "Baaki aadhi chai pe banegi."],
    ["{s}: C-grade, kind wala.", "Kind wala matlab: fixable."],
  ],
  zero: [
    ["{s}: zero.", "Is subject mein aap dono ek doosre ke opposite. Notes compare mat karna."],
    ["{s} mein khaali haath.", "Kundli ne yahan red pen chala diya. Baaki subjects dekho."],
    ["{s}: blank.", "Blank matlab khatam nahi, matlab yahan mehnat lagegi."],
    ["{s} mein zero.", "Classical rule hai, verdict nahi. Hum bas maths bata rahe hain."],
    ["{s}: shunya.", "Aryabhata ko proud feel hoga. Aapko thoda kam."],
    ["{s}: no marks.", "Yahan aap dono alag syllabus padh rahe ho."],
    ["{s} mein ek bhi number nahi.", "Iska matlab: is topic pe baat pehle karo."],
    ["{s}: zero, ouch.", "Ouch, par fatal nahi. Neeche cancellations dekho."],
    ["{s} mein khaata nahi khula.", "Agla over baaki hai."],
    ["{s}: fail, technically.", "Technically. Real life mein retest hota hai."],
    ["{s}: zero marks.", "Yahi woh chapter hai jahan fights shuru hoti hain. Note kar lo."],
    ["{s} mein kuch nahi mila.", "Marksheet honest hai. Aap bhi raho."],
    ["{s}: ek bada zero.", "Isko joke bana do, issue nahi."],
    ["{s}: absent.", "Kundli ne attendance mein cross laga diya."],
    ["Zero in {s}.", "Bahut logon ka yahi subject weak hota hai. Aap akele nahi."],
    ["{s}: koi match nahi.", "Is cheez mein aapko compromise ki class lagegi."],
    ["{s} mein zero aaya.", "Traditional check strict hai. Aap thode flexible bano."],
    ["{s}: red mark.", "Red mark se dar mat, red flag se samjho."],
    ["{s} mein khaali.", "Yahan ek doosre ke style ko samajhna padega, copy nahi."],
    ["{s}: nil.", "Nil batata hai kahan dhyaan dena hai. Bas itna."],
    ["{s}: zero, seedha.", "Seedhi baat: is area mein patience chahiye."],
  ],
};

export function remark(checkId: string, koota: string, score: number, max: number): { band: Band; text: Couplet } {
  const band = bandOf(score, max);
  const s = SUBJECTS[koota]?.subject ?? koota;
  const c = pickSeeded(`${checkId}:mark:${koota}`, REMARKS[band]);
  return { band, text: [c[0].replaceAll("{s}", s), c[1].replaceAll("{s}", s)] };
}

/** Overall result line on the marksheet (by band of the total, the engine's band). Two lines. */
const RESULT: Record<"low" | "average" | "good" | "excellent", Couplet[]> = {
  excellent: [
    ["Result: distinction.", "Gunas ne RSVP bhej diya: haan."],
    ["Result: merit list.", "Kundli bhi thoda impress hai."],
    ["Result: first class with honours.", "Ab bas ek doosre ka exam mat lo."],
  ],
  good: [
    ["Result: first division.", "Compatible, aur itna masala ki bore na ho."],
    ["Result: pass, achhe se.", "Spice bhi hai, sense bhi."],
    ["Result: solid pass.", "Kundli ne thumbs up diya, aankh maar ke."],
  ],
  average: [
    ["Result: pass.", "Beech ka score: mehnat dono taraf se chahiye."],
    ["Result: second division.", "Kaam karega, agar dono kaam karo."],
    ["Result: theek-thaak pass.", "Classic middle: yahan se story aap likhte ho."],
  ],
  low: [
    ["Result: compartment.", "Low score, high entertainment. Possible, patience ke saath."],
    ["Result: re-exam.", "Number kam, kahani lambi. Hasna mat bhoolna."],
    ["Result: supplementary.", "Kundli strict hai. Aap dono kind raho."],
  ],
};
export const resultLine = (checkId: string, band: keyof typeof RESULT): Couplet => pickSeeded(`${checkId}:result`, RESULT[band] ?? RESULT.average);

/** Plain explanations (no outcome claims). */
export const DOSHA_PLAIN = {
  nadi: "Nadi dosha means both Moons fall in the same of three energy groups, so the Energy Type subject scores zero. Traditional matchmakers treat it as the heaviest flag. It is a rule from old texts, not a prediction.",
  bhakoot: "Bhakoot dosha means your Moon signs sit in one of the classically awkward distances (2/12, 5/9 or 6/8 signs apart), so Life Direction scores zero. Old texts read it as plans pulling different ways.",
  mangal: "Mangal Dosh (Manglik) is checked per person: Mars in house 1, 2, 4, 7, 8 or 12, counted from the rising sign, the Moon and Venus. Classical cancellations switch it off, and two Manglik charts cancel each other.",
  cancelled: "Cancelled: a classical exception applies, so traditional checks set this flag aside.",
  notCancelled: "No classical cancellation applies. It stays a traditional flag, not a verdict.",
};

export const CANCEL_RULE: Record<string, string> = {
  mars_own_or_exalted_sign: "Mars sits in its own or exalted sign",
  mars_conjunct_jupiter: "Mars is with Jupiter",
  mars_aspected_by_jupiter: "Jupiter looks at Mars",
};
export const cancelRule = (r: string) => CANCEL_RULE[r] ?? r.replace(/_/g, " ");

export const REMARK_BANKS = REMARKS;
