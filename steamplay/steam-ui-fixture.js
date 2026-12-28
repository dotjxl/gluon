// Synthetic module. Use local names unlike Steam's and keep per-game and
// global settings separate. Only this file is executed by the UI check.
const assert = require('node:assert/strict');
const translate = key => key, linux = () => false, tabs = [], enabled = true;
const selector = `#AppProperties_Compat_SelectTool`;
linux()&&tabs.push({title:translate(`#AppProperties_CompatibilityPage`)});
linux()&&tabs.push({title:translate(`#AppProperties_CompatibilityPage`)});
const pages = {Compatibility:{visible:enabled&&linux(),title:translate(`#Settings_Page_Compatibility`)}};
const element = (type, props) => ({type,...props});
const jsxRuntime = {jsx:element, jsxs:element}, section='section', picker='picker', toggle='toggle';
function globalPage(props){return(0,jsxRuntime.jsxs)(section,{label:translate(`#Settings_SteamPlay_SteamPlay`),children:[(0,jsxRuntime.jsx)(picker,{}),(0,jsxRuntime.jsx)(toggle,{setting:`compat_show_all_tools`,value:true})]})}
function gamePage(props){return(0,jsxRuntime.jsxs)(section,{label:translate(`#Settings_SteamPlay_SteamPlay`),children:[(0,jsxRuntime.jsx)(picker,{details:props.details}),(0,jsxRuntime.jsx)(toggle,{setting:`compat_show_all_tools`,value:true})]})}
const requests=[], api={}, react={useCallback:f=>f};
function send(msg){return reply(msg,{ePrivilege:1,eClientExecutionSite:2})}api.SpecifyCompatTool=send;
function reply(msg) { requests.push(msg); return {BSuccess:()=>msg.tool_name!=='fail'}; }
function query(id){return[{},react.useCallback(choice=>{api.SpecifyCompatTool({appid:id,tool_name:choice})},[id])]}
class Overview {get is_invalid_os_type(){return this.most_available_per_client_data.is_invalid_os_type}}
function banner(game){return [game.is_invalid_os_type&&(0,jsxRuntime.jsx)(warning,{}),translate(`#GameList_Entry_Invalid_OSType2`)]}
class Panel {
    render(){let status=this.GetStatus(),info=this.GetDetailsText(),pct=this.GetProgressBarPct(),other=1;return info}
    GetStatus() {} GetDetailsText() {return 'stock'} GetProgressBarPct() {}
}
const files = {strFileTypeName:translate(`#AddNonSteam_Filter_Exe_MacOS`),rFilePatterns:[`*.app`]};
const icons = {strFileTypeName:`Image Files (*.tga,*.png)`,rFilePatterns:[`*.tga`,`*.png`]};
function platform(app) {return option=>{switch(option){case 5:return linux()&&!deck()?native(app):windows()?!0:app.is_available_on_current_platform&&!app.is_invalid_os_type;default:return true}}}
const match = (group, test) => !group.rgOptions.length || group.rgOptions.some(test);
class Filter {
    constructor(prev){this.m_filterSpec={other:0,strSearchText:prev&&prev.strSearchText||``,filterGroups:[0,1,2].map(()=>({rgOptions:[]}))}}
    includes(app){const groups=this.m_filterSpec.filterGroups;if(!match(groups[1],platform(app))||!match(groups[2],platform(app)))return false;return true}
    search(app){const groups=this.m_filterSpec.filterGroups;if(!match(groups[1],platform(app))||!match(groups[2],platform(app)))return false;return true}
    Reset(){this.m_filterSpec.strSearchText=``,this.m_filterSpec.filterGroups.forEach(g=>g.rgOptions=[])}
    get bIsEmpty(){return this.searchText.length==0&&this.m_filterSpec.filterGroups.every(g=>!g.rgOptions.length)}
    get searchText(){return this.m_filterSpec.strSearchText}
    GetSelectedOptions(key){return this.m_filterSpec.filterGroups[key].rgOptions}
    SelectOption(key,value,on){let choices=this.m_filterSpec.filterGroups[key].rgOptions;if(on)choices.push(value)}
    BIsSelected(key,value){return this.GetSelectedOptions(key).includes(value)}
    summary(){let result=[];let options=this.GetSelectedOptions(1);options.length>0&&result.push(options.map(opt=>{if(opt==5){return 'Mac'}}));return result.flat()}
}
const store={currentAppFilter:new Filter(),SelectCollectionsAppFilterOption(...args){this.currentAppFilter.SelectOption(...args)}};
const css=(...names)=>names.filter(Boolean).join(' '), bar='bar', tip='tip', apple='apple', penguin='penguin';
function toolbar(){
    let show=true,disabled=false,isLinux=false,active=store.currentAppFilter.BIsSelected(1,5);return(0,jsxRuntime.jsxs)(`div`,{className:bar,children:[show&&(0,jsxRuntime.jsxs)(tip,{direction:`top`,nDelayShowMS:240,toolTipContent:translate(isLinux?`#GameList_View_Platform_Linux`:`#GameList_View_Platform_Apple`),className:css(`a-b`,disabled&&`_off-`,active&&`2-on-`),onClick:()=>disabled||select(1,5,!active),children:[isLinux&&(0,jsxRuntime.jsx)(penguin,{}),!isLinux&&(0,jsxRuntime.jsx)(apple,{})]})]})
}

async function check() {
    assert.equal(tabs.length,2);
    assert.equal(pages.Compatibility.visible,true);
    assert.equal(pages.Compatibility.title,'Gluon');
    assert.equal(globalPage().children.length,3);
    assert.equal(gamePage({details:{}}).children.length,2);
    const settings=globalThis.__GLUON_SETTINGS__;
    query(123)[1]('gluon-proton');
    assert.equal(settings.specifyVerified,undefined);
    query(undefined);
    assert.equal(await settings.specifyVerified('save'),true);
    assert.equal(await settings.specifyVerified('fail'),false);
    assert.equal(await settings.launchQuery(123,'launch'),true);
    assert.deepEqual(requests.map(m=>[m.appid,m.tool_name]),[[123,'gluon-proton'],[0,'save'],[0,'fail'],[123,'launch']]);
    settings.playBarDetail=()=> 'Preparing';
    assert.equal(new Panel().render(),'Preparing');
    settings.playBarDetail=()=>null;
    assert.equal(new Panel().render(),'stock');
    assert.ok(files.rFilePatterns.includes('*.exe') && icons.rFilePatterns.includes('*.exe'));
    const filter=store.currentAppFilter;
    assert.equal(toolbar().children.length,2);
    toolbar().children[0].onClick();
    assert.equal(filter.bIsEmpty,false);
    assert.ok(toolbar().children[0].className.includes('2-on-'));
    assert.match(filter.summary()[0],/Windows/);
    assert.equal(filter.includes({appid:2}),true);
    assert.equal(filter.search({appid:1}),false);
    assert.equal(filter.includes({appid:4}),false);
    assert.equal(new Filter(filter.m_filterSpec).bIsEmpty,false);
    filter.SelectOption(1,5,true);
    assert.equal(filter.includes({appid:1}),true);
    assert.equal(filter.includes({appid:2}),true);
    filter.Reset();
    assert.equal(filter.bIsEmpty,true);
    console.log('Steam UI fixture passed for Settings, Properties, Play and library filters');
}
check().catch(error=>{console.error(error);process.exitCode=1});
