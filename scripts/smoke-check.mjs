import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const html=read("../index.html"),app=read("../app.js"),worker=read("../service-worker.js"),manifest=JSON.parse(read("../manifest.webmanifest")),edge=read("../supabase/functions/friday-chat/index.ts");
const baselineMigration=read("../supabase/migrations/20261213024113_secure_conversation_ownership_and_rls.sql");
const indexMigration=read("../supabase/migrations/20261213024129_index_conversation_owner.sql");
const timestampMigration=read("../supabase/migrations/20261213040640_add_message_created_at_default.sql");
const memoryMigration=read("../supabase/migrations/20261213050000_add_private_personal_memory.sql");
const memoryPolicyMigration=read("../supabase/migrations/20261213050001_optimize_personal_memory_rls_policies.sql");
const approvalInvokerMigration=read("../supabase/migrations/20261213050004_use_invoker_for_action_approval_response.sql");

for(const id of ["authForm","email","password","signup","account","newchat","chats","messages","composer","prompt","send","notice","listen","stopListen","voiceToggle","voiceStatus","memoryCard","memoryForm","memoryCategory","memoryContent","memoryList","saveMemory","approvalCard","approvalList","approvalStatus"])assert.match(html,new RegExp('id="'+id+'"'),"Missing UI element: "+id);
assert.match(html,/Content-Security-Policy/);
assert.match(html,/Gemini<small>Adaptador listo<\/small>/);
assert.match(html,/Claude<small>API de pago<\/small>/);
assert.match(html,/DeepSeek<small>API de pago<\/small>/);
assert.match(html,/<script type="module" src="\.\/app\.js"><\/script>/);
assert.doesNotMatch(html,/<script(?! type="module")/i,"Unexpected inline/classic script");
assert.match(app,/onAuthStateChange/);
assert.match(app,/from\("personal_memories"\)/);
assert.match(app,/from\("action_approvals"\)/);
assert.match(app,/respond_to_action_approval/);
assert.match(app,/function loadApprovals\(\)/);
assert.match(app,/function loadMemories\(\)/);
assert.match(app,/sensitivity: "normal"/);
assert.match(app,/memoryList/);
assert.match(app,/window\.prompt\("Editar recuerdo"/);
assert.match(app,/personal_memories.*update/);
assert.match(app,/SpeechRecognition \|\| window\.webkitSpeechRecognition/);
assert.match(app,/recognition\.continuous = true/);
assert.match(app,/recognition\.lang = "es-MX"/);
assert.match(app,/function speakText\(text\)/);
assert.match(app,/function stopListening\(\)/);
assert.match(app,/document\.visibilityState !== "visible"/);
assert.match(app,/requestSubmit\(\)/);
assert.match(html,/La escucha solo funciona mientras esta página permanezca abierta y activa/);
assert.match(app,/functions\.invoke\("friday-chat"/);
assert.match(app,/textContent/);
assert.doesNotMatch(app,/innerHTML\s*=/,"Unsafe HTML injection sink");
assert.doesNotMatch(html+app,/sb_secret_|service_role|AI_API_KEY/i,"Backend secret identifier leaked into frontend");
assert.match(edge,/Fail closed: never guess which named secret is the service-role key/);
assert.match(edge,/parsed\.default && typeof parsed\.default === "string"/);
assert.doesNotMatch(edge,/Object\.values\(parsed\)/,"Service-role secret selection must not guess an arbitrary key");

// Auth/session privacy regressions: private content is cleared on identity changes,
// and late responses must not repaint a previous account's conversation.
assert.match(app,/function clearPrivateView\(\)/);
assert.match(app,/function clearPrivateView\(\)[\s\S]*?\$\("memoryContent"\)\.value = ""/);
assert.match(app,/\$\("memoryCategory"\)\.value = ""/);
assert.match(app,/\$\("saveMemory"\)\.disabled = false/);
assert.match(app,/sessionEpoch\s*\+=\s*1/);
assert.match(app,/sessionEpoch\s*\+=\s*1;\s*busy\s*=\s*false;/);
assert.match(app,/epoch !== sessionEpoch/);
assert.match(app,/currentSession\?\.user\?\.id !== userId/);
assert.match(app,/const epoch = sessionEpoch;\s*const userId = currentSession\.user\.id;\s*const category = \$\("memoryCategory"\)\.value\.trim\(\);/);
assert.match(app,/if \(epoch !== sessionEpoch \|\| currentSession\?\.user\?\.id !== userId\) return;/);
assert.match(app,/if \(epoch === sessionEpoch && currentSession\?\.user\?\.id === userId\) \{\s*\$\("saveMemory"\)\.disabled = false;/);
assert.match(app,/Keep auth callbacks synchronous: no network work inside onAuthStateChange/);

assert.equal(manifest.name,"F.R.I.D.A.Y. Personal AI");
assert.equal(manifest.display,"standalone");
for(const asset of ["./","./index.html","./app.js","./manifest.webmanifest","./icon.svg"])assert.ok(worker.includes(asset),"Missing precache asset: "+asset);
assert.match(edge,/consume_ai_rate_limit/);
assert.match(edge,/AI_PROVIDER/);
assert.match(edge,/GEMINI_API_KEY/);
assert.match(edge,/generateContent/);
assert.match(edge,/"x-goog-api-key": aiKey/);
assert.match(edge,/geminiRes\.status === 429/);
assert.match(edge,/AI_PROVIDER.*disabled/);
assert.match(edge,/AI_OPENAI_FREE_CREDITS_VERIFIED/);
assert.match(edge,/model !== "gemini-3\.8-flash"/);
assert.match(edge,/auth\/v1\/user/);
assert.match(baselineMigration,/create table if not exists public\.conversations/);
assert.match(baselineMigration,/enable row level security/);
assert.match(indexMigration,/conversations_user_id_idx/);
assert.match(indexMigration,/messages_conversation_id_idx/);
assert.match(timestampMigration,/alter table public\.messages alter column created_at set default now\(\)/);
assert.ok(existsSync(new URL("../icon.svg",import.meta.url)));
console.log("F.R.I.D.A.Y. smoke checks passed.");

assert.match(approvalInvokerMigration,/security invoker/i);
assert.match(approvalInvokerMigration,/action_approvals_update_own_pending/);
assert.ok(approvalInvokerMigration.includes("grant update (status, responded_at)"));

// Conversation creation and initial session refresh must not repaint or open
// private state after the authenticated identity changes mid-request.
assert.match(app,/const epoch = sessionEpoch;\s*const userId = currentSession\.user\.id;\s*\$\("newchat"\)\.disabled = true;/);
assert.match(app,/if \(epoch !== sessionEpoch \|\| currentSession\?\.user\?\.id !== userId\) return;[\s\S]*?await openChat\(data\.id\);/);
assert.match(app,/const startingEpoch = sessionEpoch;[\s\S]*?if \(startingEpoch !== sessionEpoch && currentSession\?\.user\?\.id !== data\?\.session\?\.user\?\.id\) return;/);
