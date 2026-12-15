import {createStudentSso} from '../../student-sso-backend/client/student-sso.js';
export const CLOUD_SESSION_KEY='slide-studio-student-session';
export const SSO_URL=import.meta.env?.VITE_STUDENT_SSO_URL||'https://sso.technikh.com';
// Retire the old tab-stored admission/phone credentials on upgrade.
export function forgetStudentSession(){try{sessionStorage.removeItem(CLOUD_SESSION_KEY);localStorage.removeItem(CLOUD_SESSION_KEY);}catch{/* restricted browser storage */}}
export function createStudentCloud({baseUrl=SSO_URL,fetcher=fetch}={}){
  let server,sso;
  try{server=new URL(baseUrl).origin;sso=createStudentSso({baseUrl,appId:'slidestudio',fetcher});}
  catch{const unavailable=async()=>{throw new Error('Your school sign-in service needs setup. Ask your teacher for help; you can keep creating here.');};return Object.fromEntries(['restore','signIn','signOut','list','load','save','share','unshare','readShared'].map(name=>[name,unavailable]));}
  const decorate=session=>({...session,server});
  return {
    restore:async()=>decorate(await sso.restore()),
    signIn:async(admission,phone)=>decorate(await sso.login(admission,phone)),
    signOut:()=>sso.logout(),
    async list(){const result=await sso.action('list');if(!Array.isArray(result))throw new Error('Your cloud list could not be read. Please try again.');return result;},
    load:(_session,id)=>sso.action('load',{id}),
    save(session,presentation,document,asNew=false){
      const link=presentation.cloudLink;
      const ownLink=!asNew&&link?.server===server&&link?.accountKey===session.accountKey;
      return sso.action('save',{id:ownLink?link.id:crypto.randomUUID(),expected_version:ownLink?link.version:null,document});
    },
    share:(_session,id)=>sso.share('share',id),unshare:(_session,id)=>sso.share('unshare',id),
    readShared:(id,token)=>sso.readShared(id,token),
  };
}
