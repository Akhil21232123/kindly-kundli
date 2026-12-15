/**
 * "Your 2027" copy bank. Every line is keyed to a computed fact: which house (counted from the natal Moon) a graha
 * transits, whether classical gochar calls it good, Sade Sati / Dhaiya, retrogrades. Hinglish, Roman script.
 * No health, money or marriage OUTCOME claims (CLAUDE.md 7): we talk about focus, energy and timing, never results.
 */

/** Life area of each house from the Moon (1–12), in plain words. */
export const HOUSE: Record<number, { area: string; short: string }> = {
  1: { area: "khud ki identity aur energy", short: "you" },
  2: { area: "ghar-parivaar, baatein aur savings ki aadatein", short: "family & words" },
  3: { area: "himmat, content, chhote trips aur bhai-behen", short: "courage & content" },
  4: { area: "ghar, maa aur mann ka sukoon", short: "home & peace" },
  5: { area: "pyaar, creativity aur padhai", short: "love & creativity" },
  6: { area: "daily routine, kaam ki grind aur competition", short: "routine & grind" },
  7: { area: "partnerships aur rishte", short: "partnerships" },
  8: { area: "achanak badlaav, secrets aur deep research", short: "sudden shifts" },
  9: { area: "kismat, teachers, lambi yatra aur beliefs", short: "luck & learning" },
  10: { area: "career, kaam aur public image", short: "career" },
  11: { area: "dost, network aur badi wishes", short: "friends & wins" },
  12: { area: "letting go, neend, kharche aur videsh", short: "letting go" },
};

/** What each focus answer cares about (houses from the Moon). */
export const FOCUS_HOUSES: Record<string, number[]> = {
  love: [5, 7, 11], career: [10, 6, 11, 3], self: [1, 9, 12, 8], peace: [4, 12, 9], people: [11, 3, 2, 4],
};
export const FOCUS_LABEL: Record<string, string> = {
  love: "pyaar", career: "career aur padhai", self: "khud pe kaam", peace: "sukoon", people: "dost aur family",
};

/** Slow-graha year themes: [when good, when testing]. */
export const THEME: Record<string, [string, string]> = {
  Jupiter: ["Guru {area} mein baith ke grow karwa raha hai. Yahan haath daalo, yahan seekh milegi.",
    "Guru {area} se guzar raha hai: seekh milegi, par zyada sochne se kaam dheema hoga. Ek cheez pe tiko."],
  Saturn: ["Shani {area} mein tumhare saath hai: mehnat seedhi dikhegi. Discipline = superpower.",
    "Shani {area} ka exam le raha hai: shortcut nahi chalega, routine chalega. Dheere, par pakka."],
  Rahu: ["Rahu {area} mein jugaad aur hunger de raha hai. Bade moves ka saal.",
    "Rahu {area} pe obsession chadhaayega. Excitement achha, par overdo mat karna."],
  Ketu: ["Ketu {area} se attachment kam kar raha hai, aur isi se aasaani milegi.",
    "Ketu {area} mein thoda khaalipan dega. Purana chhodo, jagah banegi."],
};

export const BAND_WORD: Record<string, string> = { strong: "Full power", good: "Achha flow", mixed: "Mixed signals", testing: "Exam season", heavy: "Slow lane" };
export const YEAR_LINE: Record<string, string[]> = {
  strong: ["2027 tumhara launch saal hai. Jo shuru karoge, chal padega.", "Grah tumhari team mein hain. Bas ghabraana mat."],
  good: ["2027 mein flow tumhare saath hai, bas sahi mahine pakadne hain.", "Achha saal: zyada mehnat nahi, sahi timing chahiye."],
  mixed: ["2027 ek remix hai: kuch mahine full volume, kuch pe pause.", "Saal mein dono hain: chances bhi, checks bhi. Timing hi game hai."],
  testing: ["2027 tumhe gym karwayega: mushkil sets, par strong niklenge.", "Saal thoda tough coach jaisa hai. Sunoge toh fayda."],
  heavy: ["2027 slow-cook saal hai: jaldi nahi, gehra. Neev banane ka time.", "Grah kehte hain: is saal sprint nahi, marathon. Aur marathon tum kar loge."],
};

export const SHANI_LINE: Record<string, string> = {
  sade_sati_rising: "Sade Sati shuru (pehla charan): Shani tumhare Chandra se 12th mein. Kharche aur neend pe nazar, letting go ka time.",
  sade_sati_peak: "Sade Sati ka beech (doosra charan): Shani tumhare Chandra pe. Pressure dikhega, par jo banaoge woh tikega.",
  sade_sati_setting: "Sade Sati ka aakhri charan: Shani Chandra se 2nd mein. Baaton aur ghar ke budget mein samajhdaari.",
  kantaka_shani: "Kantaka Shani (Dhaiya): Shani Chandra se 4th mein. Ghar aur mann ka sukoon protect karo.",
  ashtama_shani: "Ashtama Shani (Dhaiya): Shani Chandra se 8th mein. Achanak badlaav aayenge: plan B ready rakho.",
};

/** Month lines: by band, then "{lead}" = the graha driving the month, "{area}" = its house area. */
export const MONTH_LINE: Record<string, string[]> = {
  strong: ["{lead} {area} ko boost kar raha hai. Is mahine bada move banta hai.", "Is mahine {lead} tumhari side pe: {area} mein jo try karoge, chalega.",
    "Green signal: {lead} {area} mein. Pitch karo, pucho, shuru karo.", "{Area}: is mahine darwaaze khulenge. {lead} ka full support hai.",
    "Saal ke top mahino mein se ek. {lead} {area} mein momentum de raha hai.", "Jo kaam atka tha, ab chalega: {lead} {area} ko aage dhakel raha hai."],
  good: ["{lead} {area} mein madad kar raha hai. Chhote steps, achha result.", "Steady mahina: {lead} {area} ko support de raha hai.",
    "{Area} mein halka tailwind. {lead} ka saath hai, use karo.", "Achha flow: {area} mein consistency ka fal dikhega. {lead} saath hai.",
    "{lead} {area} pe meherbaan. Naye logon se milna, naye plans banana: dono theek.", "Smooth mahina for {area}. {lead} keh raha hai: bas lage raho."],
  mixed: ["Mixed mahina: {lead} {area} mein khinchaav laayega, par raasta bhi.", "Aadha green, aadha yellow. {Area} mein soch samajh ke chalo.",
    "{lead} {area} mein ulta-seedha khel raha hai. Bade faisle thoda aage.", "{Area}: kuch din full speed, kuch din pause. {lead} ka mood swing.",
    "Na zyada push, na zyada pause: {lead} {area} mein balance maang raha hai.", "Is mahine {area} mein double-check rule. {lead} ke signals mixed hain."],
  testing: ["{lead} {area} pe pressure daal raha hai. Patience rakho, react kam.", "Test mahina: {area} mein jaldbaazi mat karo. {lead} dheere chalwa raha hai.",
    "{Area} mein friction. {lead} sikha raha hai ki boundaries kaise banaate hain.", "{lead} {area} mein homework de raha hai. Shortcut nahi, seedha raasta.",
    "Is mahine {area} mein expectations thodi kam rakho. {lead} sabr dekh raha hai.", "{Area} mein ek-do mushkil baatein. {lead} keh raha hai: jawab kal dena."],
  heavy: ["Slow mahina: {lead} {area} ko bhaari bana raha hai. Rest bhi strategy hai.", "{lead} {area} mein brake laga raha hai. Naye promises kam, purane poore.",
    "Low-battery mahina for {area}. Charge karo, agle mahine ke liye bacha ke rakho.", "{Area} mein bojh mehsoos hoga. {lead} sikha raha hai: sab ek saath nahi.",
    "Is mahine {area} mein 'no' bolna seekho. {lead} energy bachaane ko keh raha hai.", "{lead} {area} pe dhund laga raha hai. Bade faisle agle mahine."],
};

export const RETRO_LINE: Record<string, string> = {
  Mercury: "Budh vakri: texts do baar padho, contracts teen baar.",
  Venus: "Shukra vakri: ex ka 'hey' aa sakta hai. Socho, phir reply.",
  Mars: "Mangal vakri: gussa slow-motion mein. Bahas kal pe daalo.",
  Jupiter: "Guru vakri: purane lessons revise hone ka time.",
  Saturn: "Shani vakri: adhoore kaam wapas table pe.",
};
export const GRAHA_HI: Record<string, string> = { Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Mercury: "Budh", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani", Rahu: "Rahu", Ketu: "Ketu" };
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
