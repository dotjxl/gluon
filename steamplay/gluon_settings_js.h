#ifndef GLUON_SETTINGS_JAVASCRIPT_H
#define GLUON_SETTINGS_JAVASCRIPT_H
// Keep UI availability aligned with native explicit choices. AppDetails may
// report an empty resolved name for an unavailable chosen tool, so app-priority
// entries take precedence even when their name is empty. Windows-only defaults
// must remain usable without relying on an explicit Gluon mapping being present.
#define GLUON_INVALID_OS_GETTER \
    "get is_invalid_os_type(){const bad=this.most_available_per_client_data?.is_invalid_os_type;if(!bad)return false;" \
    "const p=globalThis.__NOTPROTON_NATIVE_PLATFORM__,d=globalThis.appDetailsStore?.GetAppDetails(this.appid)," \
    "n=d?.strCompatToolName||\"\",gluon=/^(gluon|gluon-proton)$/.test(n),explicit=d?.nCompatToolPriority>=250;" \
    "if(n===\"gluon.none\"||explicit&&!gluon)return true;if(gluon)return false;if(n)return true;" \
    "if(p?.windowsLaunchOnly?.has(this.appid)||p?.windows?.has(this.appid)&&!p.mac?.has(this.appid))return false;" \
    "return !(globalThis.__GLUON_SETTINGS__?.effectiveMac32&&p?.mac32?.has(this.appid))}"

// Steam draws a popup, and plays its sound, wherever its overlay focus is. The
// Mac client never reports that focus for a Gluon game, so achievements were
// drawn on the desktop behind a full-screen game. Steam does know which app is
// focused: answer with it while that Gluon game's own Steam overlay is running.
// A focus that Steam reports itself always wins.
#define GLUON_OVERLAY_FOCUS_SCRIPT \
    "if(!globalThis.__GLUON_SETTINGS__.overlayFocus){globalThis.__GLUON_SETTINGS__.overlayFocus=store=>{" \
    "const ownApp=store?.GetFocusedOverlayAppID,ownPid=store?.GetFocusedOverlayPID;let focus={};const asked=new Set();" \
    "if([ownApp,ownPid,store?.GetFocusedAppID].some(f=>typeof f!==\"function\"))return;" \
    "const tool=id=>globalThis.appDetailsStore?.GetAppDetails(id)?.strCompatToolName," \
    "game=()=>{try{const id=store.GetFocusedAppID();return id&&/^(gluon|gluon-proton)$/.test(tool(id)||\"\")&&" \
    "globalThis.NotificationStore.GetAppsWithOverlayRunning().includes(id)?id:0}catch{return 0}};" \
    "store.GetFocusedOverlayAppID=()=>ownApp.call(store)||game();" \
    "store.GetFocusedOverlayPID=()=>{if(ownApp.call(store))return ownPid.call(store);const id=game();return id&&id===focus.appid&&focus.pid||0};" \
    "try{globalThis.SteamClient.System.UI.RegisterForFocusChangeEvents(e=>{focus=e?.focusedApp||{};const id=focus.appid;" \
    "if(!id||asked.has(id))return;asked.add(id);try{if(!tool(id))globalThis.appDetailsStore.RequestAppDetails(id)?.catch?.(()=>{})}catch{}})}catch{}};" \
    "const install=globalThis.__GLUON_SETTINGS__.overlayFocus,name=\"FocusedAppWindowStore\";" \
    "if(globalThis[name])install(globalThis[name]);else Object.defineProperty(globalThis,name,{configurable:true,enumerable:true,get:()=>undefined," \
    "set:value=>{Object.defineProperty(globalThis,name,{value,configurable:true,enumerable:true,writable:true});install(value)}});}\n"

// An actual Settings section, using the page's JSX runtime and an accessible
// switch. The native command never writes a Steam compatibility mapping.
#define GLUON_SETTINGS_SCRIPT \
    "globalThis.__GLUON_SETTINGS__.status=()=>globalThis.__GLUON_SETTINGS__.effectiveMac32?\"Automatic 32-bit Mac support is active.\":\"Automatic 32-bit Mac support is off.\";" \
    "if(typeof globalThis.addEventListener===\"function\"&&!globalThis.__GLUON_SETTINGS__.listening){globalThis.__GLUON_SETTINGS__.listening=true;" \
    "globalThis.addEventListener(\"storage\",e=>{if(e.key!==\"gluon.mac32.changed\"||!e.newValue)return;const s=globalThis.__GLUON_SETTINGS__;" \
    "s.autoMac32=s.effectiveMac32=e.newValue.startsWith(\"1:\");const t=globalThis.document?.querySelector('input[name=gluon_auto_mac32]');" \
    "if(t){t.checked=s.effectiveMac32;t.closest(\"div\")?.querySelector(\"[role=status]\")?.replaceChildren(s.status())}})};" \
    "globalThis.__GLUON_SETTINGS__.render=J=>J(\"div\",{style:{padding:\"12px 0\"},children:[" \
    "J(\"label\",{style:{display:\"flex\",alignItems:\"center\",gap:12,cursor:\"pointer\"},children:[" \
    "J(\"input\",{type:\"checkbox\",role:\"switch\",name:\"gluon_auto_mac32\",defaultChecked:globalThis.__GLUON_SETTINGS__.autoMac32," \
    "onChange:async e=>{const t=e.currentTarget,v=t.checked,s=t.closest(\"div\").querySelector(\"[role=status]\");" \
    "t.disabled=true;try{const f=globalThis.__GLUON_SETTINGS__.specifyVerified||globalThis.__GLUON_SETTINGS__.specify||(typeof globalThis.SteamClient?.Apps?.SpecifyCompatTool===\"function\"?n=>SteamClient.Apps.SpecifyCompatTool(0,n):null);if(!f)throw Error();" \
    "const r=await f(v?\"__gluon_settings_mac32_on_v1\":\"__gluon_settings_mac32_off_v1\");" \
    "if(r===false||r?.success===false)throw Error();const g=globalThis.__GLUON_SETTINGS__;g.autoMac32=g.effectiveMac32=v;s.textContent=g.status();try{globalThis.localStorage?.setItem(\"gluon.mac32.changed\",(v?\"1:\":\"0:\")+Date.now())}catch{}}" \
    "catch{t.checked=!v;s.textContent=\"The setting could not be saved. Please try again.\"}finally{t.disabled=false}}})," \
    "J(\"span\",{children:\"Use Gluon for 32-bit Mac games\"})]})," \
    "J(\"p\",{style:{opacity:.75,lineHeight:1.5,margin:\"10px 0 0 28px\"},children:" \
    "\"Automatically use the Windows version when a game's Mac version is 32-bit. 64-bit Mac games keep their native version.\"})," \
    "J(\"p\",{role:\"status\",\"aria-live\":\"polite\",style:{marginLeft:28},children:globalThis.__GLUON_SETTINGS__.status()})," \
    "globalThis.__GLUON_SETTINGS__.renderOptIn(J,\"preload\",\"preloadWine\",\"Preload Wine\",\"Warm the Windows runtime when Steam opens.\")," \
    "globalThis.__GLUON_SETTINGS__.renderOptIn(J,\"updates\",\"automaticUpdates\",\"Automatically update Gluon\",\"Check GitHub for stable releases and install them after Steam and Wine quit.\")," \
    "globalThis.__GLUON_SETTINGS__.renderOptIn(J,\"notch\",\"notchBar\",\"Keep games below the notch\",\"On a MacBook with a notch, shrink full-screen games slightly and put a black bar at the top so the notch never covers them. Applies the next time a game starts.\")]});\n" \
    "globalThis.__GLUON_SETTINGS__.renderOptIn=(J,key,property,label,description)=>J(\"div\",{style:{paddingTop:12},children:[" \
    "J(\"label\",{style:{display:\"flex\",alignItems:\"center\",gap:12,cursor:\"pointer\"},children:[" \
    "J(\"input\",{type:\"checkbox\",role:\"switch\",name:\"gluon_\"+key,defaultChecked:globalThis.__GLUON_SETTINGS__[property]," \
    "onChange:async e=>{const t=e.currentTarget,v=t.checked,g=globalThis.__GLUON_SETTINGS__,s=t.closest(\"div\").querySelector(\"[role=status]\");" \
    "t.disabled=true;try{const f=g.specifyVerified||g.specify||(typeof globalThis.SteamClient?.Apps?.SpecifyCompatTool===\"function\"?n=>SteamClient.Apps.SpecifyCompatTool(0,n):null);" \
    "if(!f)throw Error();const r=await f(\"__gluon_settings_\"+key+(v?\"_on_v1\":\"_off_v1\"));" \
    "if(r===false||r?.success===false)throw Error();g[property]=v;s.textContent=\"\";" \
    "try{globalThis.localStorage?.setItem(\"gluon.\"+key+\".changed\",(v?\"1:\":\"0:\")+Date.now())}catch{}}" \
    "catch{t.checked=!v;s.textContent=\"The setting could not be saved. Please try again.\"}finally{t.disabled=false}}})," \
    "J(\"span\",{children:label})]})," \
    "J(\"p\",{style:{opacity:.85,lineHeight:1.5,margin:\"10px 0 0 28px\"},children:" \
    "description})," \
    "J(\"p\",{role:\"status\",\"aria-live\":\"polite\",style:{marginLeft:28}})]});\n" \
    "if(typeof globalThis.addEventListener===\"function\"&&!globalThis.__GLUON_SETTINGS__.listeningPreload){" \
    "globalThis.__GLUON_SETTINGS__.listeningPreload=true;globalThis.addEventListener(\"storage\",e=>{" \
    "const found={\"gluon.preload.changed\":[\"preload\",\"preloadWine\"],\"gluon.updates.changed\":[\"updates\",\"automaticUpdates\"],\"gluon.notch.changed\":[\"notch\",\"notchBar\"]}[e.key];" \
    "if(!found||!e.newValue)return;const [key,property]=found,g=globalThis.__GLUON_SETTINGS__;" \
    "const enabled=e.newValue.startsWith(\"1:\");g[property]=enabled;const t=globalThis.document?.querySelector('input[name=gluon_'+key+']');if(t)t.checked=enabled})}\n" \
    "globalThis.__GLUON_SETTINGS__.macOnlyLabel=(J,id)=>globalThis.__NOTPROTON_NATIVE_PLATFORM__?.mac32Only?.has(id)?" \
    "J(\"p\",{style:{color:\"#aab5bf\",fontSize:13,lineHeight:1.4,margin:\"10px 24px\"},children:\"32-bit Mac only · Requires a legacy Mac runtime\"}):null;\n" \
    "if(!globalThis.__GLUON_SETTINGS__.playBarDetail){const panels=new WeakMap();" \
    "const messages=[\"\",\"Preparing the runtime\",\"Checking game files and Steam Cloud\",\"Setting up Windows files\",\"Waiting for the previous session\",\"Opening the game\"];" \
    "globalThis.__GLUON_SETTINGS__.playBarDetail=panel=>{const stock=panel.GetDetailsText(),app=panel.props.overview,id=app.appid," \
    "action=panel.state.unGameActionID,query=globalThis.__GLUON_SETTINGS__.launchQuery;" \
    "if(panel.props.strGameActionDetailsOverride||app.BIsSelectedClientLocal?.()===false||!query||!Number.isInteger(id)||id<=0||id>4294967295)return stock;" \
    "let state=panels.get(panel);" \
    "if(state?.id!==id||action&&state.action!==action){panels.delete(panel);state=undefined;}" \
    "if(!state&&action){state={id,action,text:\"\",deadline:performance.now()+125000,grace:0};panels.set(panel,state);" \
    "const current=state,live=()=>!panel.m_bMounted&&panel.props.overview.appid===id&&panels.get(panel)===current;" \
    "const refresh=async()=>{if(!live())return;let text=\"\";const now=performance.now();" \
    "if(now<current.deadline&&document.visibilityState!==\"hidden\"){try{const bit=k=>query(id,\"__gluon_launch_v1_bit_\"+k);" \
    "if(await bit(0)&&live()){const values=await Promise.all([bit(1),bit(2),bit(4)]);const phase=values.reduce((n,v,i)=>n+(v===true?1<<i:0),0);" \
    "if(messages[phase])text=\"Gluon · \"+messages[phase];}}catch{}}" \
    "if(!live())return;if(current.text!==text){current.text=text;panel.forceUpdate();}" \
    "if(panel.state.unGameActionID===action||text)current.grace=0;else if(!current.grace)current.grace=now+2000;" \
    "if(now<current.deadline&&(!current.grace||now<current.grace))setTimeout(refresh,350);};setTimeout(refresh,0);}" \
    "return state?.text||stock;};}\n" \
    GLUON_OVERLAY_FOCUS_SCRIPT
#endif
