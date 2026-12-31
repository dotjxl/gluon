// The exact production Settings script, emitted by the CI driver, runs against
// a JSX/DOM bridge. This verifies persistence commands and visible failures.
const fs = require('fs'), vm = require('vm'), assert = require('assert/strict');
const context = {SteamClient:{Apps:{SpecifyCompatTool: async (...args) => { context.calls.push(args); if(context.fail)throw Error('save failed');return true; }}},calls:[]};
const listeners=[];
context.addEventListener=(type,listener)=>{assert.equal(type,'storage');listeners.push(listener)};
vm.createContext(context);
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8'), context);
const settings = context.__GLUON_SETTINGS__;
// Use the exact generated overview getter; raw invalid OS flags are true in
// these cases, so a mistaken clear would hide a real unsupported/native state.
const overview=vm.runInContext(fs.readFileSync(process.argv[3],'utf8'),context);
context.__NOTPROTON_NATIVE_PLATFORM__={mac:new Set([32,64,480]),windows:new Set([11,32,64,480]),mac32:new Set([32]),windowsLaunchOnly:new Set([480]),mac32Only:new Set([43])};
let details;
context.appDetailsStore={GetAppDetails:()=>details};
const invalid=(id,chosen,priority,enabled=true)=>{
 details=chosen===undefined?undefined:{strCompatToolName:chosen,nCompatToolPriority:priority};
 settings.effectiveMac32=enabled;
 return Object.getOwnPropertyDescriptor(overview,'is_invalid_os_type').get.call({appid:id,most_available_per_client_data:{is_invalid_os_type:true}});
};
assert.equal(invalid(11,'',0,false),false,'unmapped Windows-only defaults remain usable with an empty name');
assert.equal(invalid(11,undefined,undefined,false),false,'Windows default does not require AppDetails to contain Gluon');
assert.equal(invalid(32,'gluon.none',undefined),true,'explicit None blocks Mac32 automatic UI availability');
assert.equal(invalid(32,'',250),true,'an unavailable explicit tool with empty resolved name remains blocked');
assert.equal(invalid(32,'other-tool',250),true,'explicit other tool is not presented as Gluon');
assert.equal(invalid(32,'gluon-proton',250,false),false,'explicit Gluon remains usable when global automatic policy is off');
assert.equal(invalid(32,'',0),false,'confirmed Mac32 uses the enabled automatic policy');
assert.equal(invalid(32,'',0,false),true,'disabled Mac32 automatic policy preserves unsupported state');
assert.equal(invalid(64,'',0),true,'Mac64 is never made eligible by the Mac32 policy');
assert.equal(invalid(480,'',0,false),false,'proven Windows-only launch stays usable despite common Mac flag and disabled Mac32 preference');
assert.equal(invalid(480,'gluon.none',250,false),true,'explicit None wins over the proven Windows launch fallback');
assert.equal(invalid(480,'other-tool',250,false),true,'explicit other tool wins over the proven Windows launch fallback');
assert.equal(invalid(11,'gluon.none',250),true,'Windows explicit None remains respected');
settings.effectiveMac32=false;

const jsx=(type,props)=>({type,...props});
const page = settings.render(jsx), label=page.children[0], input=label.children[0];
const preload=page.children[3].children[0].children[0];
assert.equal(preload.defaultChecked,false);
const updates=page.children[4].children[0].children[0];
assert.equal(updates.defaultChecked,false);
assert.equal(updates.role,'switch');
const notch=page.children[5].children[0].children[0];
assert.equal(settings.notchBar,false,'the bootstrap carries the saved notch preference');
assert.equal(notch.defaultChecked,false);
assert.equal(notch.role,'switch');
assert.equal(notch.name,'gluon_notch');
assert.equal(preload.role,'switch');
assert.match(settings.macOnlyLabel(jsx,43).children,/32-bit Mac only/);
assert.equal(settings.macOnlyLabel(jsx,32),null);
assert.equal(settings.macOnlyLabel(jsx,64),null);
assert.equal(input.role,'switch');assert.equal(input.defaultChecked,false);
assert.equal(label.children[1].children,'Use Gluon for 32-bit Mac games');
assert.match(page.children[1].children,/64-bit Mac games keep their native version/);
assert.match(page.children[2].children,/support is off/,'an unchecked saved setting reports the effective policy');
const status={textContent:''};
const target={checked:true,disabled:false,closest:()=>({querySelector:()=>status})};
(async()=>{
 await input.onChange({currentTarget:target});
 assert.equal(context.calls[0][0],0);assert.equal(context.calls[0][1],'__gluon_settings_mac32_on_v1');
 assert.equal(settings.autoMac32,true);assert.equal(target.disabled,false);assert.match(status.textContent,/support is active/);assert.equal(settings.effectiveMac32,true);
 context.fail=true;target.checked=false;
 await input.onChange({currentTarget:target});
 assert.equal(target.checked,true);assert.equal(settings.autoMac32,true);assert.match(status.textContent,/could not be saved/);
 // Later chunks must keep the live setting rather than resetting it to the old
 // startup snapshot.
 vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),context);
 assert.equal(settings.autoMac32,true);
 // A newer Steam page supplies its own CompatManager query setter. Use it
 // when the older SteamClient.Apps API is absent.
 const nativeCalls=[];
 settings.specify=async name=>{nativeCalls.push(name);return true};
 context.SteamClient=undefined;target.checked=false;
 await input.onChange({currentTarget:target});
 assert.equal(nativeCalls[0],'__gluon_settings_mac32_off_v1');assert.equal(settings.autoMac32,false);
 settings.specifyVerified=async()=>false;target.checked=true;
 await input.onChange({currentTarget:target});
 assert.equal(nativeCalls.length,1,'the acknowledged route takes precedence');
 assert.equal(target.checked,false);assert.equal(settings.effectiveMac32,false);
 assert.match(status.textContent,/could not be saved/);
 delete settings.specifyVerified;
 target.checked=true;
 await preload.onChange({currentTarget:target});
 assert.equal(nativeCalls[1],'__gluon_settings_preload_on_v1');
 assert.equal(settings.preloadWine,true);
 assert.equal(settings.autoMac32,false);
 settings.specifyVerified=async()=>false;
 target.checked=false;
 await preload.onChange({currentTarget:target});
 assert.equal(target.checked,true);
 assert.equal(settings.preloadWine,true);
 delete settings.specifyVerified;
 target.checked=true;
 await updates.onChange({currentTarget:target});
 assert.equal(nativeCalls[2],'__gluon_settings_updates_on_v1');
 assert.equal(settings.automaticUpdates,true);
 target.checked=false;
 await updates.onChange({currentTarget:target});
 assert.equal(nativeCalls[3],'__gluon_settings_updates_off_v1');
 assert.equal(settings.automaticUpdates,false);
 target.checked=true;
 await notch.onChange({currentTarget:target});
 assert.equal(nativeCalls[4],'__gluon_settings_notch_on_v1');
 assert.equal(settings.notchBar,true);
 // Another Steam window follows each switch, and only the one that changed.
 const boxes={};
 context.document={querySelector:selector=>boxes[selector]??={checked:null}};
 const changed=(key,newValue)=>listeners.forEach(listener=>listener({key,newValue}));
 changed('gluon.notch.changed','0:1');
 assert.equal(settings.notchBar,false);
 assert.equal(boxes['input[name=gluon_notch]'].checked,false);
 changed('gluon.updates.changed','1:2');
 assert.equal(settings.automaticUpdates,true);
 changed('gluon.preload.changed','0:3');
 assert.equal(settings.preloadWine,false);
 changed('unrelated','1:4');changed(null,null);
 assert.equal(settings.notchBar,false);
 assert.deepEqual(Object.keys(boxes).sort(),['input[name=gluon_notch]','input[name=gluon_preload]','input[name=gluon_updates]']);
 const timers=new Set();
 context.setTimeout=fn=>{timers.add(fn);return fn};
 context.document={visibilityState:'visible'};
 let now=1;
 context.performance={now:()=>now};
 const stage=()=>{const next=timers.values().next().value;timers.delete(next);return next()};
 let current=0, redraws=0, queries=0;
 settings.launchQuery=async(id,command)=>{assert.equal(id,123);queries++;const bit=Number(command.at(-1));return bit?Boolean(current&bit):Boolean(current)};
 const panel={props:{overview:{appid:123}},state:{unGameActionID:0},
              GetDetailsText:()=>'Synchronizing Cloud',forceUpdate:()=>redraws++};
 const detail=()=>settings.playBarDetail(panel);
 assert.equal(detail(),'Synchronizing Cloud');
 assert.equal(timers.size,0,'idle library has no Gluon polling');
 panel.state.unGameActionID=1;
 assert.equal(detail(),'Synchronizing Cloud');
 await stage();
 assert.equal(redraws,0,'retain Steam text until the Gluon launcher is active');
 current=3;
 await stage();
 assert.equal(redraws,1);
 assert.equal(detail(),'Gluon · Setting up Windows files');
 panel.state.unGameActionID=0;
 current=5;
 await stage();
 assert.equal(detail(),'Gluon · Opening the game','follow Gluon past the end of the Steam action');
 current=0;
 await stage();
 assert.equal(detail(),'Synchronizing Cloud');
 now+=2100;
 await stage();
 assert.equal(timers.size,0,'polling stops after the action and Gluon stage end');
 panel.state.unGameActionID=2;
 detail();
 const count=queries;
 panel.m_bMounted=true;
 await stage();
 assert.equal(queries,count,'unmount cancels pending work');
 assert.equal(timers.size,0);
 // Steam's popups follow its overlay focus, which stays 0 for a Gluon game.
 // Use the focused app instead, but only for a Gluon game with an overlay.
 const makeSteam=()=>{
  const steam={requested:[],listeners:[],tools:{10:'gluon-proton',20:'',30:'gluon.none',50:'gluon'},overlays:[]};
  steam.SteamClient={System:{UI:{RegisterForFocusChangeEvents:listener=>steam.listeners.push(listener)}}};
  steam.appDetailsStore={GetAppDetails:id=>id in steam.tools?{strCompatToolName:steam.tools[id]}:undefined,
                         RequestAppDetails:async id=>{steam.requested.push(id);throw Error('not available')}};
  steam.NotificationStore={GetAppsWithOverlayRunning:()=>steam.overlays};
  class FocusStore {
   app=0;own=[0,0];
   GetFocusedAppID(){return this.app}
   GetFocusedOverlayAppID(){return this.own[0]}
   GetFocusedOverlayPID(){return this.own[1]}
  }
  const store=new FocusStore();
  steam.focus=(appid,pid)=>{store.app=appid;steam.listeners.forEach(listener=>listener({focusedApp:{appid,pid}}))};
  steam.store=store;
  steam.window=vm.createContext(steam);
  return steam;
 };
 const script=fs.readFileSync(process.argv[2],'utf8');
 const popupTarget=store=>[store.GetFocusedOverlayAppID(),store.GetFocusedOverlayPID()];
 for(const early of [true,false]){
  // Gluon's script normally runs before Steam creates its store.
  const steam=makeSteam(), {store}=steam;
  if(!early)steam.FocusedAppWindowStore=store;
  vm.runInContext(script,steam);
  if(early){
   assert.equal(steam.FocusedAppWindowStore,undefined);
   vm.runInContext('FocusedAppWindowStore=store',steam);
  }
  assert.equal(steam.FocusedAppWindowStore,store,'Steam keeps its own store');
  assert.equal(Object.getOwnPropertyDescriptor(steam,'FocusedAppWindowStore').writable,true);
  vm.runInContext(script,steam);
  assert.equal(steam.listeners.length,1,'later chunks do not install it twice');
  assert.deepEqual(popupTarget(store),[0,0],'nothing is focused');
  steam.focus(10,1234);
  assert.deepEqual(popupTarget(store),[0,0],'a game without an overlay keeps desktop popups');
  steam.overlays=[10,20,30,40];
  assert.deepEqual(popupTarget(store),[10,1234],'popups follow the focused Gluon game');
  steam.focus(769,1);
  assert.deepEqual(popupTarget(store),[0,0],'popups return to the desktop with Steam');
  for(const id of [20,30])steam.focus(id,5),assert.deepEqual(popupTarget(store),[0,0],'other games are untouched');
  for(let i=0;i<3;i++)steam.focus(40,6);
  assert.deepEqual(popupTarget(store),[0,0],'unknown tools are untouched');
  assert.equal(steam.requested.filter(id=>id===40).length,1,'details are requested once');
  store.own=[20,77];steam.focus(10,1234);
  assert.deepEqual(popupTarget(store),[20,77],"Steam's own focus wins");
  store.own=[0,0];store.app=50;steam.overlays=[50];
  assert.deepEqual(popupTarget(store),[50,0],'a process ID from another game is never used');
  steam.NotificationStore=undefined;
  assert.deepEqual(popupTarget(store),[0,0],'a changed Steam falls back to its own answer');
 }
 const changedSteam=makeSteam();
 changedSteam.FocusedAppWindowStore={};
 vm.runInContext(script,changedSteam);
 assert.deepEqual(Object.keys(changedSteam.FocusedAppWindowStore),[],'an unknown store is left alone');
 console.log('Gluon Settings switches, Mac-only tagline, launch status, popup focus and failure recovery passed');
})().catch(e=>{console.error(e);process.exitCode=1});
