import {SCHOOL_CLOUD} from './cloudConfig.js';

export const CLOUD_SESSION_KEY = 'slide-studio-student-session';
const CONFIG_KEY = 'slide-studio-cloud-config';
const CONFIG_ENDPOINT = 'https://expressjs-api-intranet-nameserver.onrender.com/api/config/get';
const SESSION_LIFETIME = 8 * 60 * 60 * 1000;

export function normalizeConfig(config) {
  const raw = String(config.url || config.projectUrl || config.supabaseUrl || config.project_url || '').trim().replace(/\/(rest|auth)\/v1\/?$/i, '').replace(/\/+$/, '');
  let url;
  try { url = new URL(raw); } catch { throw new Error('The school connection has an invalid address.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('The school connection must use a secure project address.');
  const anonKey = String(config.anonKey || config.apiKey || config.supabaseAnonKey || config.anon_key || '').trim();
  if (!anonKey) throw new Error('The school connection is missing its public browser key.');
  if (anonKey.startsWith('sb_secret_')) throw new Error('A private server key cannot be used in this app.');
  if (anonKey.includes('.')) {
    try {
      const claims = JSON.parse(atob(anonKey.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      if (claims.role !== 'anon') throw new Error('Only a public anonymous browser key can be used.');
    } catch { throw new Error('Only a public anonymous browser key can be used.'); }
  }
  return {url:url.origin, anonKey, name:String(config.name || 'School cloud')};
}
export function getCloudConfig() {
  const env = import.meta.env || {};
  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) return normalizeConfig({url:env.VITE_SUPABASE_URL,anonKey:env.VITE_SUPABASE_ANON_KEY});
  try { const saved=localStorage.getItem(CONFIG_KEY); if(saved)return normalizeConfig(JSON.parse(saved)); } catch { /* Use the school's public defaults. */ }
  return normalizeConfig(SCHOOL_CLOUD);
}
export async function fetchSchoolConfig(pin, fetcher=fetch, {persist=true}={}) {
  if (!String(pin).trim()) throw new Error('Enter the school connection PIN.');
  let response;
  try {
    response=await fetcher(CONFIG_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({uuid:'',pin:String(pin).trim()}),signal:AbortSignal.timeout(15000)});
  } catch { throw new Error('We could not reach the school connection. Check your internet and try again.'); }
  let result;
  try { result=await response.json(); } catch { throw new Error('The school connection could not be read. Try again.'); }
  if(!response.ok || !result.success || !result.config)throw new Error('That school PIN did not work. Check it with your teacher.');
  const config=normalizeConfig({...result.config,name:result.name});
  try { if(persist)localStorage.setItem(CONFIG_KEY,JSON.stringify(config)); } catch { /* Use it for this session without storing it. */ }
  return config;
}
export function restoreStudentSession(storage=sessionStorage) {
  try {
    const session=JSON.parse(storage.getItem(CLOUD_SESSION_KEY) || 'null');
    if(!session || !Number.isFinite(session.expiresAt) || session.expiresAt<=Date.now() || !session.admission || !session.phone || !session.student?.admission_number) {
      storage.removeItem(CLOUD_SESSION_KEY);return null;
    }
    return {...session,config:normalizeConfig(session.config)};
  } catch { return null; }
}
export function rememberStudentSession(session,storage=sessionStorage) {
  try { storage.setItem(CLOUD_SESSION_KEY,JSON.stringify(session)); } catch { /* Memory-only sign-in still works. */ }
}
export function forgetStudentSession(storage=sessionStorage) {
  try { storage.removeItem(CLOUD_SESSION_KEY); } catch { /* No persisted session to clear. */ }
}

export function createStudentCloud({config=getCloudConfig(),fetcher=fetch}={}) {
  const connection=normalizeConfig(config);
  async function rpc(name,body) {
    let response;
    try {
      response=await fetcher(`${connection.url}/rest/v1/rpc/${name}`,{method:'POST',headers:{'Content-Type':'application/json',apikey:connection.anonKey,...(connection.anonKey.split('.').length===3?{Authorization:`Bearer ${connection.anonKey}`}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});
    } catch { throw new Error('We could not reach your cloud. Your work on this device is safe. Check your internet and try again.'); }
    let data;
    try { data=await response.json(); } catch { throw new Error('The cloud sent an unreadable reply. Please try again.'); }
    if(!response.ok) {
      const error=new Error();
      error.code=data.code || 'cloud_error';
      if(['PGRST202','42883','42P01'].includes(data.code)) {
        error.code='setup_required';
        error.message=name==='slide_studio_read_shared'||name==='slide_studio_share_action'?'Presentation sharing needs a setup step. Ask your teacher to apply the presentation sharing migration.':name==='choice_student_identity'?'Student sign-in is not set up for this school yet. Ask your teacher for help.':'Your school’s cloud needs a setup step. Ask your teacher to apply the Slide Studio cloud migration. You can still save on this device.';
      } else if(response.status===401 && data.code!=='42501') {
        error.code='connection_required';error.message='The school connection needs updating. Ask your teacher to enter a current school connection PIN, then try signing in again.';
      } else if(name==='slide_studio_read_shared' && data.code==='P0002'){
        error.message='This shared presentation is unavailable. It may have been unshared, or the link may be incomplete.';
      } else if(data.code==='42501') {
        error.message='The admission number or registered phone number did not match. Please check both.';
      } else if(String(data.message).includes('cloud_conflict')) {
        error.code='conflict';error.message='There is a newer cloud copy. Open it to continue, or save this work as a new cloud copy.';
      } else if(data.code==='P0002')error.message='That cloud presentation could not be found. Refresh your cloud list and try again.';
      else if(data.code==='22023')error.message=data.message || 'This presentation could not be saved.';
      else error.message='Cloud saving is unavailable right now. Your work on this device is safe. Please try again later.';
      throw error;
    }
    return data;
  }
  function credentials(session) {
    if(!session || !Number.isFinite(session.expiresAt) || session.expiresAt<=Date.now()) {
      const error=new Error('Your student session has ended. Sign in again to use your cloud.');error.code='session_expired';throw error;
    }
    return {p_admission:session.admission,p_phone:session.phone};
  }
  return {
    async signIn(admission,phone) {
      admission=String(admission || '').trim();phone=String(phone || '').trim();
      if(!admission || !phone.replace(/\D/g,''))throw new Error('Enter your admission number and registered phone number.');
      const student=await rpc('choice_student_identity',{p_admission:admission,p_phone:phone});
      if(!student?.admission_number || !student.name)throw new Error('The school could not find your student details. Ask your teacher for help.');
      return {student:{admission_number:String(student.admission_number),name:String(student.name),grade_or_class:String(student.grade_or_class || '')},admission:String(student.admission_number),phone,config:connection,expiresAt:Date.now()+SESSION_LIFETIME};
    },
    share(session,id) {return rpc('slide_studio_share_action',{...credentials(session),p_action:'share',p_id:id});},
    unshare(session,id) {return rpc('slide_studio_share_action',{...credentials(session),p_action:'unshare',p_id:id});},
    readShared(id,token) {return rpc('slide_studio_read_shared',{p_id:id,p_share_token:token});},
    async list(session) {
      const result=await rpc('slide_studio_student_action',{...credentials(session),p_action:'list',p_payload:{}});
      if(!Array.isArray(result))throw new Error('Your cloud list could not be read. Please try again.');
      return result;
    },
    load(session,id) { return rpc('slide_studio_student_action',{...credentials(session),p_action:'load',p_payload:{id}}); },
    save(session,presentation,document,asNew=false) {
      const link=presentation.cloudLink;
      const ownLink=!asNew && link?.project===connection.url && link?.admission===session.student.admission_number.toLowerCase().trim();
      return rpc('slide_studio_student_action',{...credentials(session),p_action:'save',p_payload:{
        id:ownLink?link.id:crypto.randomUUID(),expected_version:ownLink?link.version:null,document,
      }});
    },
  };
}
