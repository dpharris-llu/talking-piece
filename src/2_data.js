/* =====================================================================
   THE TALKING PIECE — a restorative practices school simulation
   Single-file game. No libraries. Plain JS.
   Sections: 1 utilities  2 data  3 world generation  4 simulation
             5 pre-conferences  6 meetings  7 circles & training
             8 week processing  9 UI  10 save/load
   ===================================================================== */

/* ---------- 1. UTILITIES ---------- */
const VERSION = 1;
let G = null;            // the game state (fully serialisable)
let UI = {tab:'week', view:null, scene:null, modal:null};

// Seeded RNG (mulberry32). State lives in G.rng so saves are deterministic.
function rnd(){
  let t = (G.rng = (G.rng + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (a,b)=> a + Math.floor(rnd()*(b-a+1));
const pick = arr => arr[Math.floor(rnd()*arr.length)];
const chance = p => rnd() < p;
const clamp = (v,a=0,b=100)=> Math.max(a, Math.min(b, v));
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function wpick(items, wfn){ const ws=items.map(wfn); const tot=ws.reduce((s,w)=>s+w,0); let r=rnd()*tot; for(let i=0;i<items.length;i++){ r-=ws[i]; if(r<=0) return items[i]; } return items[items.length-1]; }
const esc = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = sel => document.querySelector(sel);

/* ---------- 2. DATA ---------- */
const FIRST = ["Aaliyah","Abdi","Adrian","Ahmed","Aiyana","Alejandro","Amara","Amir","Ana","Andre","Anika","Arjun","Asha","Ayden","Bao","Beatriz","Bilal","Brianna","Caleb","Camila","Carlos","Chloe","Dakota","Damian","Daniela","Darius","Deja","Destiny","Diego","Dmitri","Eli","Elena","Emeka","Emilio","Esme","Ezra","Fatima","Finn","Gabriel","Grace","Hana","Hassan","Hector","Ibrahim","Imani","Isaac","Isabella","Jada","Jalen","Jamal","Jasmine","Javier","Jaylen","Jin","Jordan","Joseph","Juniper","Kai","Kalani","Kayla","Keanu","Kenji","Khalil","Kiara","Lailani","Layla","Leo","Liam","Lina","Luca","Lucia","Luis","Malia","Marcus","Mariam","Mateo","Maya","Mei","Micah","Miguel","Mina","Nadia","Naomi","Nia","Noah","Nora","Omar","Oscar","Paloma","Priya","Quinn","Rafael","Rania","Reggie","Riley","Rosa","Rowan","Ruby","Sage","Sam","Samira","Santiago","Sefa","Simone","Sofia","Tala","Tariq","Tavita","Teo","Theo","Tiana","Tomas","Trinity","Tyrell","Valeria","Vanessa","Wren","Xavier","Yara","Yusuf","Zainab","Zion","Zoe"];
const LAST = ["Abara","Acosta","Adeyemi","Ahn","Alvarez","Baker","Banerjee","Begay","Bell","Brooks","Campbell","Castillo","Chen","Cruz","Davis","Delgado","Diallo","Dominguez","Edwards","Estrada","Fa'alogo","Fernandez","Flores","Foster","Garcia","Gonzalez","Green","Gutierrez","Haddad","Hall","Harris","Hernandez","Huang","Ibrahim","Jackson","James","Jimenez","Johnson","Kahananui","Kaur","Kim","King","Lee","Lewis","Lopez","Mahmoud","Martinez","Mendoza","Mitchell","Morales","Nakamura","Nguyen","Okafor","Ortiz","Park","Patel","Perez","Phillips","Ramirez","Reyes","Rivera","Robinson","Rodriguez","Romero","Ruiz","Santos","Scott","Shah","Silva","Singh","Soto","Tanaka","Taylor","Thomas","Torres","Tran","Turner","Vargas","Vasquez","Walker","Washington","Williams","Wilson","Wright","Yazzie","Young","Zhang"];
const SCHOOL_A = ["Cedar","Mesa","Willow","Harbor","Riverside","Lincoln","Sierra","Juniper","Oak Hollow","Lakeview","Pinecrest","Canyon","Maple","Westbrook","Sunridge","Bayside"];
const SCHOOL_B = ["Middle School","Middle School","Middle School","Junior High","Academy"];
const SUBJECTS = ["English","Math","Science","Social Studies","PE","Art","Music","Spanish"];
const TITLES = ["Ms.","Mr.","Mx."];
const PLACES = ["lockers","cafeteria","gym","bus line","stairwell","library","quad","bathroom hallway"];
const ITEMS = ["earbuds","phone charger","calculator","hoodie","sneakers","lunch money","sketchbook","water bottle"];
const RUMORS = ["was caught stealing at the mall","has a crush on a teacher","got held back","cheated on the science test","talks about their friends behind their backs","lied about their family"];

// Hidden traits, 0–10. Each pre-conference/circle reveals hints.
const TRAITS = {
  shame:   {label:"Shame",            hint:"tends to hide when they feel exposed; 'why' questions make them shut down"},
  anger:   {label:"Anger",            hint:"runs hot; needs time and space before they can talk"},
  fear:    {label:"Fear",             hint:"watchful and anxious; safety comes first"},
  voice:   {label:"Need to be heard", hint:"opens up when someone really listens; goes quiet when talked over"},
  pride:   {label:"Pride",            hint:"cares a lot about how they look in front of others"},
  home:    {label:"Home stress",      hint:"carrying something heavy from outside school"},
  trust:   {label:"Trust in adults",  hint:"how much they believe adults will be fair"}
};

/* Case types. {R}=responsible, {H}=harmed, {P}=place, {I}=item, {U}=rumour */
const CASES = {
  fight:{label:"Fight", ap:0.85, sev:3, staffHarmed:false, circleOK:false,
    sum:["{R} and {H} got into a fight by the {P}. {H} has a scraped elbow and {R} a split lip.","{R} shoved {H} into the {P} wall and it turned into a fight before staff got there."],
    act:"put my hands on {H}",
    impact:["My arm still hurts and everyone keeps re-playing the video.","I can't walk past the {P} without feeling sick.","My mom had to leave work to come get me. She was so upset."],
    needs:["I need to know it's not going to happen again.","I want the video taken down.","I want them to actually say what they did, not 'sorry if.'"],
    repair:["Stay away from the {P} at lunch for a while and keep my hands to myself.","Tell my friends to delete the video.","Say what I did to {H}, for real, and figure out how not to let it get that far."]},
  theft:{label:"Theft", ap:0.6, sev:2, staffHarmed:false, circleOK:false,
    sum:["{H}'s {I} went missing from their backpack. It turned up in {R}'s locker.","{R} was seen taking {H}'s {I} from the {P}."],
    act:"took {H}'s {I}",
    impact:["My family saved up for that. I had to tell my dad I lost it.","Now I don't trust anybody with my stuff.","I felt stupid for leaving it there."],
    needs:["I want it back or paid for.","I want them to tell me why me.","I just want to stop feeling like I have to guard everything."],
    repair:["Give it back and pay for what's broken, even if it takes a while.","Help in the office after school to earn the money.","Tell {H} why I did it."]},
  groupchat:{label:"Cruel group chat", ap:0.4, sev:3, staffHarmed:false, circleOK:true,
    sum:["{R} started a group chat that posted edited photos of {H} with mean captions. About twenty students were in it.","Screenshots surfaced of a group chat where {R} and others mocked {H}'s body and family."],
    act:"made the chat about {H} and posted those pictures",
    impact:["I don't want to come to school. Everyone saw.","I deleted all my accounts. I don't even know who's my friend now.","I keep checking my phone at night to see if there's more."],
    needs:["I want the chat deleted, all of it.","I want the people in it to know it wasn't funny.","I want an adult to actually check that it's over."],
    repair:["Delete the chat and the pictures and ask everyone in it to delete theirs.","Say in front of the people in the chat that I was wrong.","Not post anything about {H} again."]},
  cursing:{label:"Cursing at a teacher", ap:0.7, sev:2, staffHarmed:true, circleOK:false,
    sum:["{R} swore at {H} in front of the class and walked out.","When {H} asked {R} to put their phone away, {R} cursed at them and slammed a chair."],
    act:"cussed out {H} in front of everybody",
    impact:["I lay awake thinking about whether I'm reaching any of them.","The class watched me get disrespected. It changes the room.","Honestly? It hurt. I like that kid."],
    needs:["I need to know what was really going on with them.","I need the class to see this can be repaired.","I need us to have a plan for next time they're overwhelmed."],
    repair:["Apologize to {H}, and to the class.","Have a signal with {H} so I can step out before I blow up.","Help {H} after class this week."]},
  vandalism:{label:"Vandalism", ap:0.7, sev:2, staffHarmed:true, circleOK:false,
    sum:["{R} tagged the {P} wall with marker. {H}, the custodian, spent the evening scrubbing it.","{R} broke a sink in the {P} and flooded the floor. {H} was there until 8pm cleaning up."],
    act:"messed up the {P}",
    impact:["Nobody thinks about who cleans it up. I missed my kid's game.","It feels like this building doesn't matter to them.","My back is wrecked and I'm behind on everything else."],
    needs:["I want them to see what it takes to fix it.","I want them to say it to my face.","I want them to care about this place a little."],
    repair:["Work with {H} to clean and repaint.","Pay toward the repair.","Make something good for that wall, like a mural with the art club."]},
  exclusion:{label:"Exclusion", ap:0.1, sev:1, staffHarmed:false, circleOK:true,
    sum:["{R} has been organizing their friends to shut {H} out at lunch. {H} has been eating in the library.","{H}'s teacher noticed {R} telling others not to partner with {H} in class."],
    act:"told everyone not to sit with {H}",
    impact:["I eat in the library now. I tell my mom I have friends.","I don't raise my hand anymore.","I started faking sick so I could stay home."],
    needs:["I don't need to be best friends. I just want it to stop.","I want to be able to sit somewhere without everyone looking.","I want someone to notice if it starts again."],
    repair:["Stop telling people not to sit with {H}.","Include {H} in our group project.","Tell my friends I was wrong."]},
  rumour:{label:"Rumour", ap:0.25, sev:2, staffHarmed:false, circleOK:true,
    sum:["{R} spread a rumour that {H} {U}. It's all over the 7th grade.","{H} came to the office crying after hearing what {R} said: that {H} {U}."],
    act:"told people that {H} {U}",
    impact:["People I don't even know are looking at me weird.","My friends asked if it's true. Even them.","I can't concentrate. I just replay it."],
    needs:["I want them to tell people it isn't true.","I want them to know how bad it got.","I want to stop being the joke."],
    repair:["Tell the people I told that it isn't true.","Say sorry to {H}, without excuses.","Think before I say stuff about people."]},
  defiance:{label:"'Defiance'", ap:0.45, sev:1, staffHarmed:true, circleOK:false, subjective:true,
    sum:["{H} wrote up {R} for 'defiance and disrespect': rolling eyes and refusing to move seats.","{R} was sent out of {H}'s class for 'attitude' after asking why they were being singled out."],
    act:"wouldn't move seats when {H} told me to",
    impact:["I felt challenged in front of the class.","I don't know how to reach this kid and it's wearing on me.","Honestly, I was having a rough day."],
    needs:["I need my class to run.","I need to understand what's going on with them.","I need us to start over."],
    repair:["Talk to {H} about what was going on, calmly.","Agree on a way to tell {H} when something feels unfair.","Start fresh on Monday."]}
};

const MOTIVE = { // responsible person's "What were you thinking?" by dominant trait
  anger:["I was so mad I couldn't think. Everything went red.","They kept pushing and pushing. I snapped."],
  pride:["Everybody was watching. I couldn't just back down.","I didn't want to look soft in front of my friends."],
  home:["Honestly? Stuff at home is bad right now. I just wanted something to go my way.","I hadn't slept. Things at my house have been loud."],
  shame:["I wasn't thinking. I don't know. I'm just bad at this stuff.","...I don't know. I feel stupid even talking about it."],
  fear:["I thought if I didn't do it first, it would happen to me.","I was scared they'd come after me, so I went first."],
  voice:["Nobody ever listens to me, so I guess I made them notice.","I told a teacher before and nothing happened."],
  trust:["Adults never do anything, so I handled it myself.","I didn't think anybody would care."]
};
const HTHOUGHT = { // harmed person's "What did you think when you realized?"
  fear:["I thought it was going to keep happening and nobody could stop it.","I was scared to come back to school."],
  pride:["I thought everyone would think I'm a joke.","I was embarrassed. I didn't want anyone to see me upset."],
  voice:["I thought nobody would believe me.","I thought, here we go again, nobody's going to listen."],
  shame:["I thought maybe I deserved it.","I thought there was something wrong with me."],
  anger:["I wanted to get them back. Honestly.","I was furious."],
  home:["I thought, great, one more thing.","I didn't want my family to find out. They have enough going on."],
  trust:["I figured adults wouldn't do anything anyway.","I didn't think telling would help."]
};
const HARDEST = {
  fear:"Feeling unsafe in my own school.", pride:"Everyone seeing it.", voice:"Nobody asking me how I was.",
  shame:"Thinking it was my fault.", anger:"Not being able to do anything about it.",
  home:"Not being able to tell anyone at home.", trust:"Feeling like no adult had my back."
};

/* Framework: Amplify RJ's "What is Restorative Justice?" tree.
   Roots = mindset & values, Trunk = proactive practices,
   Branches = processes, Fruit = outcomes. */
const ROOTS = {
  assumptions:["Humans are good, wise, and powerful","We are interconnected","We are relationship-driven","Everyone is gifted","Everyone is capable","We are holistic","We are what we practice"],
  values:["Interconnection","Equity","Indigenous roots","Compassion","Respect","Self-determination","Multiple truths"]
};
// Proactive practices (the trunk). cost = hours.
const PRACTICES = {
  checkin:  {label:"Check-in circle",           cost:2, who:"class", desc:"A circle in one homeroom: a talking piece, a centerpiece, and a check-in round. Builds belonging and shows you who's carrying what."},
  agree:    {label:"Communal agreements",       cost:2, who:"class", desc:"Help a homeroom co-create how they want to treat each other. Fewer referrals from that class for weeks."},
  connect:  {label:"Communication for connection", cost:3, who:"teacher", desc:"Coach a teacher in affective statements and restorative questions. Raises buy-in and lowers that teacher's referrals."},
  identity: {label:"Identity work",             cost:3, who:"teacher", desc:"Reflect with a teacher on socialization, power, and privilege: who gets written up for 'defiance,' and why. Improves equity."},
  staffcare:{label:"Staff community-care circle", cost:2, who:"staff", desc:"A circle for adults. Teachers who feel cared for have more room to care. Raises buy-in across the staff."},
  selfcare: {label:"Self-care",                 cost:1, who:"self",  desc:"Protect your own capacity. You can't hold space for others on empty. Restores energy."}
};
