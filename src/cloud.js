import {createClient} from '@supabase/supabase-js';
const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
/** Only public, publishable credentials belong in this client. */
export const cloud=url&&key?createClient(url,key,{auth:{flowType:'pkce'}}):null;
/** Initiates Google OAuth, returning to the actual deployed base path. */
export async function loginGoogle(){
 if(!cloud)throw new Error('Cloud not configured');
 const {error}=await cloud.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
 if(error)throw error;
}
/** Reads only the authenticated user's private project documents under RLS. */
export async function loadCloudGames(){
 const {data,error}=await cloud.from('escape_projects').select('document').order('updated_at',{ascending:false});
 if(error)throw error;return data.map(row=>row.document);
}
/** Upserts one private project, including questionnaire answers. */
export async function saveCloudGame(game,ownerId){
 const {error}=await cloud.from('escape_projects').upsert({id:game.id,owner_id:ownerId,document:game,updated_at:new Date().toISOString()});
 if(error)throw error;
}
/** Permanently deletes one project owned by the signed-in user. */
export async function deleteCloudGame(id){
 const {error}=await cloud.from('escape_projects').delete().eq('id',id);if(error)throw error;
}
