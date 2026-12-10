var Bt=Object.defineProperty;var Jt=Object.getOwnPropertyDescriptor;var S=(n,e,t,r)=>{for(var s=r>1?void 0:r?Jt(e,t):e,i=n.length-1,o;i>=0;i--)(o=n[i])&&(s=(r?o(e,t,s):o(s))||s);return r&&s&&Bt(e,t,s),s};var pe=globalThis,de=pe.ShadowRoot&&(pe.ShadyCSS===void 0||pe.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,we=Symbol(),Xe=new WeakMap,Z=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==we)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(de&&e===void 0){let r=t!==void 0&&t.length===1;r&&(e=Xe.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),r&&Xe.set(t,e))}return e}toString(){return this.cssText}},z=n=>new Z(typeof n=="string"?n:n+"",void 0,we),ke=(n,...e)=>{let t=n.length===1?n[0]:e.reduce((r,s,i)=>r+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+n[i+1],n[0]);return new Z(t,n,we)},Ke=(n,e)=>{if(de)n.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let r=document.createElement("style"),s=pe.litNonce;s!==void 0&&r.setAttribute("nonce",s),r.textContent=t.cssText,n.appendChild(r)}},Ee=de?n=>n:n=>n instanceof CSSStyleSheet?(e=>{let t="";for(let r of e.cssRules)t+=r.cssText;return z(t)})(n):n;var{is:zt,defineProperty:Ft,getOwnPropertyDescriptor:Vt,getOwnPropertyNames:qt,getOwnPropertySymbols:Yt,getPrototypeOf:Wt}=Object,he=globalThis,Ze=he.trustedTypes,Gt=Ze?Ze.emptyScript:"",Xt=he.reactiveElementPolyfillSupport,Q=(n,e)=>n,ee={toAttribute(n,e){switch(e){case Boolean:n=n?Gt:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,e){let t=n;switch(e){case Boolean:t=n!==null;break;case Number:t=n===null?null:Number(n);break;case Object:case Array:try{t=JSON.parse(n)}catch{t=null}}return t}},me=(n,e)=>!zt(n,e),Qe={attribute:!0,type:String,converter:ee,reflect:!1,useDefault:!1,hasChanged:me};Symbol.metadata??=Symbol("metadata"),he.litPropertyMetadata??=new WeakMap;var L=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Qe){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let r=Symbol(),s=this.getPropertyDescriptor(e,r,t);s!==void 0&&Ft(this.prototype,e,s)}}static getPropertyDescriptor(e,t,r){let{get:s,set:i}=Vt(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:s,set(o){let a=s?.call(this);i?.call(this,o),this.requestUpdate(e,a,r)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Qe}static _$Ei(){if(this.hasOwnProperty(Q("elementProperties")))return;let e=Wt(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(Q("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Q("properties"))){let t=this.properties,r=[...qt(t),...Yt(t)];for(let s of r)this.createProperty(s,t[s])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[r,s]of t)this.elementProperties.set(r,s)}this._$Eh=new Map;for(let[t,r]of this.elementProperties){let s=this._$Eu(t,r);s!==void 0&&this._$Eh.set(s,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let r=new Set(e.flat(1/0).reverse());for(let s of r)t.unshift(Ee(s))}else e!==void 0&&t.push(Ee(e));return t}static _$Eu(e,t){let r=t.attribute;return r===!1?void 0:typeof r=="string"?r:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let r of t.keys())this.hasOwnProperty(r)&&(e.set(r,this[r]),delete this[r]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Ke(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,r){this._$AK(e,r)}_$ET(e,t){let r=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,r);if(s!==void 0&&r.reflect===!0){let i=(r.converter?.toAttribute!==void 0?r.converter:ee).toAttribute(t,r.type);this._$Em=e,i==null?this.removeAttribute(s):this.setAttribute(s,i),this._$Em=null}}_$AK(e,t){let r=this.constructor,s=r._$Eh.get(e);if(s!==void 0&&this._$Em!==s){let i=r.getPropertyOptions(s),o=typeof i.converter=="function"?{fromAttribute:i.converter}:i.converter?.fromAttribute!==void 0?i.converter:ee;this._$Em=s;let a=o.fromAttribute(t,i.type);this[s]=a??this._$Ej?.get(s)??a,this._$Em=null}}requestUpdate(e,t,r,s=!1,i){if(e!==void 0){let o=this.constructor;if(s===!1&&(i=this[e]),r??=o.getPropertyOptions(e),!((r.hasChanged??me)(i,t)||r.useDefault&&r.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,r))))return;this.C(e,t,r)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:r,reflect:s,wrapped:i},o){r&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),i!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||r||(t=void 0),this._$AL.set(e,t)),s===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,i]of this._$Ep)this[s]=i;this._$Ep=void 0}let r=this.constructor.elementProperties;if(r.size>0)for(let[s,i]of r){let{wrapped:o}=i,a=this[s];o!==!0||this._$AL.has(s)||a===void 0||this.C(s,void 0,i,a)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(r=>r.hostUpdate?.()),this.update(t)):this._$EM()}catch(r){throw e=!1,this._$EM(),r}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};L.elementStyles=[],L.shadowRootOptions={mode:"open"},L[Q("elementProperties")]=new Map,L[Q("finalized")]=new Map,Xt?.({ReactiveElement:L}),(he.reactiveElementVersions??=[]).push("2.1.2");var Oe=globalThis,et=n=>n,fe=Oe.trustedTypes,tt=fe?fe.createPolicy("lit-html",{createHTML:n=>n}):void 0,at="$lit$",D=`lit$${Math.random().toFixed(9).slice(2)}$`,lt="?"+D,Kt=`<${lt}>`,H=document,ne=()=>H.createComment(""),re=n=>n===null||typeof n!="object"&&typeof n!="function",Ne=Array.isArray,Zt=n=>Ne(n)||typeof n?.[Symbol.iterator]=="function",Le=`[ 	
\f\r]`,te=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,nt=/-->/g,rt=/>/g,N=RegExp(`>|${Le}(?:([^\\s"'>=/]+)(${Le}*=${Le}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),st=/'/g,it=/"/g,ct=/^(?:script|style|textarea|title)$/i,Pe=n=>(e,...t)=>({_$litType$:n,strings:e,values:t}),c=Pe(1),x=Pe(2),zn=Pe(3),j=Symbol.for("lit-noChange"),p=Symbol.for("lit-nothing"),ot=new WeakMap,P=H.createTreeWalker(H,129);function ut(n,e){if(!Ne(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return tt!==void 0?tt.createHTML(e):e}var Qt=(n,e)=>{let t=n.length-1,r=[],s,i=e===2?"<svg>":e===3?"<math>":"",o=te;for(let a=0;a<t;a++){let l=n[a],u,h,m=-1,g=0;for(;g<l.length&&(o.lastIndex=g,h=o.exec(l),h!==null);)g=o.lastIndex,o===te?h[1]==="!--"?o=nt:h[1]!==void 0?o=rt:h[2]!==void 0?(ct.test(h[2])&&(s=RegExp("</"+h[2],"g")),o=N):h[3]!==void 0&&(o=N):o===N?h[0]===">"?(o=s??te,m=-1):h[1]===void 0?m=-2:(m=o.lastIndex-h[2].length,u=h[1],o=h[3]===void 0?N:h[3]==='"'?it:st):o===it||o===st?o=N:o===nt||o===rt?o=te:(o=N,s=void 0);let y=o===N&&n[a+1].startsWith("/>")?" ":"";i+=o===te?l+Kt:m>=0?(r.push(u),l.slice(0,m)+at+l.slice(m)+D+y):l+D+(m===-2?a:y)}return[ut(n,i+(n[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),r]},se=class n{constructor({strings:e,_$litType$:t},r){let s;this.parts=[];let i=0,o=0,a=e.length-1,l=this.parts,[u,h]=Qt(e,t);if(this.el=n.createElement(u,r),P.currentNode=this.el.content,t===2||t===3){let m=this.el.content.firstChild;m.replaceWith(...m.childNodes)}for(;(s=P.nextNode())!==null&&l.length<a;){if(s.nodeType===1){if(s.hasAttributes())for(let m of s.getAttributeNames())if(m.endsWith(at)){let g=h[o++],y=s.getAttribute(m).split(D),b=/([.?@])?(.*)/.exec(g);l.push({type:1,index:i,name:b[2],strings:y,ctor:b[1]==="."?Ce:b[1]==="?"?Me:b[1]==="@"?De:V}),s.removeAttribute(m)}else m.startsWith(D)&&(l.push({type:6,index:i}),s.removeAttribute(m));if(ct.test(s.tagName)){let m=s.textContent.split(D),g=m.length-1;if(g>0){s.textContent=fe?fe.emptyScript:"";for(let y=0;y<g;y++)s.append(m[y],ne()),P.nextNode(),l.push({type:2,index:++i});s.append(m[g],ne())}}}else if(s.nodeType===8)if(s.data===lt)l.push({type:2,index:i});else{let m=-1;for(;(m=s.data.indexOf(D,m+1))!==-1;)l.push({type:7,index:i}),m+=D.length-1}i++}}static createElement(e,t){let r=H.createElement("template");return r.innerHTML=e,r}};function F(n,e,t=n,r){if(e===j)return e;let s=r!==void 0?t._$Co?.[r]:t._$Cl,i=re(e)?void 0:e._$litDirective$;return s?.constructor!==i&&(s?._$AO?.(!1),i===void 0?s=void 0:(s=new i(n),s._$AT(n,t,r)),r!==void 0?(t._$Co??=[])[r]=s:t._$Cl=s),s!==void 0&&(e=F(n,s._$AS(n,e.values),s,r)),e}var Re=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:r}=this._$AD,s=(e?.creationScope??H).importNode(t,!0);P.currentNode=s;let i=P.nextNode(),o=0,a=0,l=r[0];for(;l!==void 0;){if(o===l.index){let u;l.type===2?u=new ie(i,i.nextSibling,this,e):l.type===1?u=new l.ctor(i,l.name,l.strings,this,e):l.type===6&&(u=new Te(i,this,e)),this._$AV.push(u),l=r[++a]}o!==l?.index&&(i=P.nextNode(),o++)}return P.currentNode=H,s}p(e){let t=0;for(let r of this._$AV)r!==void 0&&(r.strings!==void 0?(r._$AI(e,r,t),t+=r.strings.length-2):r._$AI(e[t])),t++}},ie=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,r,s){this.type=2,this._$AH=p,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=r,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=F(this,e,t),re(e)?e===p||e==null||e===""?(this._$AH!==p&&this._$AR(),this._$AH=p):e!==this._$AH&&e!==j&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Zt(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==p&&re(this._$AH)?this._$AA.nextSibling.data=e:this.T(H.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:r}=e,s=typeof r=="number"?this._$AC(e):(r.el===void 0&&(r.el=se.createElement(ut(r.h,r.h[0]),this.options)),r);if(this._$AH?._$AD===s)this._$AH.p(t);else{let i=new Re(s,this),o=i.u(this.options);i.p(t),this.T(o),this._$AH=i}}_$AC(e){let t=ot.get(e.strings);return t===void 0&&ot.set(e.strings,t=new se(e)),t}k(e){Ne(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,r,s=0;for(let i of e)s===t.length?t.push(r=new n(this.O(ne()),this.O(ne()),this,this.options)):r=t[s],r._$AI(i),s++;s<t.length&&(this._$AR(r&&r._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let r=et(e).nextSibling;et(e).remove(),e=r}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},V=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,r,s,i){this.type=1,this._$AH=p,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=i,r.length>2||r[0]!==""||r[1]!==""?(this._$AH=Array(r.length-1).fill(new String),this.strings=r):this._$AH=p}_$AI(e,t=this,r,s){let i=this.strings,o=!1;if(i===void 0)e=F(this,e,t,0),o=!re(e)||e!==this._$AH&&e!==j,o&&(this._$AH=e);else{let a=e,l,u;for(e=i[0],l=0;l<i.length-1;l++)u=F(this,a[r+l],t,l),u===j&&(u=this._$AH[l]),o||=!re(u)||u!==this._$AH[l],u===p?e=p:e!==p&&(e+=(u??"")+i[l+1]),this._$AH[l]=u}o&&!s&&this.j(e)}j(e){e===p?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Ce=class extends V{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===p?void 0:e}},Me=class extends V{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==p)}},De=class extends V{constructor(e,t,r,s,i){super(e,t,r,s,i),this.type=5}_$AI(e,t=this){if((e=F(this,e,t,0)??p)===j)return;let r=this._$AH,s=e===p&&r!==p||e.capture!==r.capture||e.once!==r.once||e.passive!==r.passive,i=e!==p&&(r===p||s);s&&this.element.removeEventListener(this.name,this,r),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Te=class{constructor(e,t,r){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=r}get _$AU(){return this._$AM._$AU}_$AI(e){F(this,e)}};var en=Oe.litHtmlPolyfillSupport;en?.(se,ie),(Oe.litHtmlVersions??=[]).push("3.3.3");var pt=(n,e,t)=>{let r=t?.renderBefore??e,s=r._$litPart$;if(s===void 0){let i=t?.renderBefore??null;r._$litPart$=s=new ie(e.insertBefore(ne(),i),i,void 0,t??{})}return s._$AI(n),s};var He=globalThis,w=class extends L{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=pt(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return j}};w._$litElement$=!0,w.finalized=!0,He.litElementHydrateSupport?.({LitElement:w});var tn=He.litElementPolyfillSupport;tn?.({LitElement:w});(He.litElementVersions??=[]).push("4.2.2");var nn={attribute:!0,type:String,converter:ee,reflect:!1,hasChanged:me},rn=(n=nn,e,t)=>{let{kind:r,metadata:s}=t,i=globalThis.litPropertyMetadata.get(s);if(i===void 0&&globalThis.litPropertyMetadata.set(s,i=new Map),r==="setter"&&((n=Object.create(n)).wrapped=!0),i.set(t.name,n),r==="accessor"){let{name:o}=t;return{set(a){let l=e.get.call(this);e.set.call(this,a),this.requestUpdate(o,l,n,!0,a)},init(a){return a!==void 0&&this.C(o,void 0,n,a),a}}}if(r==="setter"){let{name:o}=t;return function(a){let l=this[o];e.call(this,a),this.requestUpdate(o,l,n,!0,a)}}throw Error("Unsupported decorator location: "+r)};function ge(n){return(e,t)=>typeof t=="object"?rn(n,e,t):((r,s,i)=>{let o=s.hasOwnProperty(i);return s.constructor.createProperty(i,r),o?Object.getOwnPropertyDescriptor(s,i):void 0})(n,e,t)}function k(n){return ge({...n,state:!0,attribute:!1})}var q=new Set,_e=new Date,Y;function ht(){_e=new Date;for(let n of[...q])n(_e)}function je(){Y!==void 0&&clearTimeout(Y),Y=void 0}function Ue(){je(),!(q.size===0||document.visibilityState!=="visible")&&(Y=setTimeout(()=>{Y=void 0,document.visibilityState==="visible"&&(ht(),Ue())},15e3-Date.now()%15e3))}function dt(){document.visibilityState==="visible"?(ht(),Ue()):je()}function mt(n){return q.size===0&&(_e=new Date,document.addEventListener("visibilitychange",dt)),q.add(n),n(_e),Y===void 0&&Ue(),()=>{!q.delete(n)||q.size>0||(document.removeEventListener("visibilitychange",dt),je())}}var d={title:"Transit Commute",loading:"Loading\u2026",chooseJourney:"Choose a journey",chooseBoard:"Choose a stop board",removed:"This journey or stop board was removed. Edit the card to choose another.",unreachable:"Can't reach Transit Commute",connectionLost:"Connection lost",scheduled:"scheduled",cancelled:"Cancelled",leaveIn:"Leave in",run:"Run",fromLocation:"from your location",next:"Next:",noUpcoming:"No upcoming window",noServices:"No services found",live:"live",noDepartures:"No departures in the next hour",liveUnavailable:"Live position unavailable",routeUnavailable:"Route not available yet",approximate:"approximate",onBoard:"On board",arrive:"arrive",stopsAway:"stops away",minLate:"min late",gps:"GPS",secAgo:"s ago",minAgo:"min ago",lastSeen:"last seen",showJourney:"Show journey details",showMap:"Show live map",editorEmpty:"Add a journey or stop board in Settings \u2192 Devices & services \u2192 Transit Commute first.",editorLayout:"Layout",editorJourney:"Journey",editorReturn:"Return trip",editorSelect:"Select\u2026",editorNone:"None",editorBoard:"Stop board",editorMax:"Max departures",layoutLeaveBy:"Leave by",layoutJourney:"Journey",layoutBoard:"Departure board",layoutMap:"Live map"},Ie={MANY_SEATS:"Many seats",FEW_SEATS:"Few seats",STANDING_ONLY:"Standing only",FULL:"Full"};var sn=[["leave_by",d.layoutLeaveBy],["journey",d.layoutJourney],["board",d.layoutBoard],["map",d.layoutMap]],U=class extends w{constructor(){super(...arguments);this._config={layout:"leave_by"};this._items=[];this._loaded=!1;this._fetched=!1}set hass(t){this._hass=t,!this._fetched&&(this._fetched=!0,t.callWS({type:"transit_commute/list"}).then(r=>{this._items=r?.items??[],this._loaded=!0}).catch(r=>{this._error=String(r?.message??r??""),this._loaded=!0}))}get hass(){return this._hass}setConfig(t){this._config={...t,layout:t?.layout??"leave_by"}}_journeys(){return this._items.filter(t=>t.type==="journey")}_partner(t){let r=this._items.find(s=>s.subentry_id===t);if(r?.pair_id)return this._journeys().find(s=>s.pair_id===r.pair_id&&s.subentry_id!==t)?.subentry_id}_emit(t){this._config=t,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:t},bubbles:!0,composed:!0}))}_onLayout(t){let r=t.target.value,{journeys:s,board:i,max_departures:o,...a}=this._config;if(r==="board"){let l=this._items.find(u=>u.type==="board")?.subentry_id;this._emit({...a,layout:r,board:i??l,max_departures:o??8})}else{let l=this._journeys()[0]?.subentry_id,u=s?.length?s:l?[l,this._partner(l)]:[];this._emit({...a,layout:r,journeys:u.filter(h=>!!h)})}}_onJourney(t){let r=t.target.value,s=this._partner(r);this._emit({...this._config,journeys:s?[r,s]:[r]})}_onReturn(t){let r=t.target.value,s=this._config.journeys?.[0];s&&this._emit({...this._config,journeys:r?[s,r]:[s]})}_onBoard(t){this._emit({...this._config,board:t.target.value})}_onMax(t){let r=Math.round(Number(t.target.value));Number.isFinite(r)&&this._emit({...this._config,max_departures:Math.min(20,Math.max(1,r))})}_options(t,r,s=!0){let i=t.some(a=>a.subentry_id===r);return[...s&&!i?[c`<option value="" disabled selected>${d.editorSelect}</option>`]:[],...t.map(a=>c`<option value=${a.subentry_id} ?selected=${a.subentry_id===r}>
        ${a.title}
      </option>`)]}render(){let t=this._config;if(!this._loaded)return c`<div class="empty">${d.loading}</div>`;if(this._error!==void 0||this._items.length===0)return c`<div class="empty">${d.editorEmpty}</div>
        ${this._error?c`<div class="err">${this._error}</div>`:p}${this._style()}`;let r=this._journeys(),s=t.journeys?.[0],i=t.journeys?.[1],o=r.filter(l=>l.subentry_id!==s),a=t.layout==="board";return c`${this._style()}
      <label>${d.editorLayout}
        <select data-field="layout" @change=${this._onLayout}>
          ${sn.map(([l,u])=>c`<option value=${l} ?selected=${l===t.layout}>${u}</option>`)}
        </select>
      </label>
      ${a?c`<label>${d.editorBoard}
              <select data-field="board" @change=${this._onBoard}>
                ${this._options(this._items.filter(l=>l.type==="board"),t.board)}
              </select>
            </label>
            <label>${d.editorMax}
              <input
                data-field="max_departures"
                type="number"
                min="1"
                max="20"
                .value=${String(t.max_departures??8)}
                @change=${this._onMax}
              />
            </label>`:c`<label>${d.editorJourney}
              <select data-field="journey" @change=${this._onJourney}>
                ${this._options(r,s)}
              </select>
            </label>
            <label>${d.editorReturn}
              <select data-field="return" @change=${this._onReturn}>
                <option value="" ?selected=${!i}>${d.editorNone}</option>
                ${i?this._options(o,i):this._options(o,void 0,!1)}
              </select>
            </label>`}`}_style(){return c`<style>
      :host { display: block; }
      label { display: block; margin-bottom: 12px; color: var(--primary-text-color); }
      select, input { display: block; width: 100%; box-sizing: border-box; margin-top: 4px; padding: 8px; }
      .err { color: var(--secondary-text-color); margin-top: 8px; }
    </style>`}};S([k()],U.prototype,"_config",2),S([k()],U.prototype,"_items",2),S([k()],U.prototype,"_error",2),S([k()],U.prototype,"_loaded",2);customElements.get("transit-commute-card-editor")||customElements.define("transit-commute-card-editor",U);var f={navy:"#1b2a4a",orange:"#e8731b",teal:"#0f8b8d",red:"#d7263d",grey:"#8a94a6",green:"#2fa84f",ink:"var(--tc-ink, #1b2a4a)"},ft=ke`
  :host {
    display: block;
    color: var(--primary-text-color);
    --tc-ink: #1b2a4a;
  }
  :host([dark]) {
    --tc-ink: #c5d0e6;
  }
  ha-card {
    background: var(--card-background-color);
    padding: 16px;
  }
  .title {
    font-weight: 500;
    font-size: 16px;
  }
  .message {
    color: var(--secondary-text-color);
    margin-top: 8px;
  }
  .chip {
    display: inline-block;
    color: #fff;
    border-radius: 12px;
    padding: 2px 10px;
    font-size: 12px;
    margin: 4px 4px 4px 0;
    white-space: nowrap;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .leave-main {
    font-size: 22px;
    font-weight: 500;
    margin-top: 8px;
  }
  .sub {
    color: var(--secondary-text-color);
    font-size: 12px;
  }
  .option-main {
    margin-top: 8px;
  }
  .option-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 6px;
    font-size: 13px;
  }
  .board-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 6px;
    font-size: 13px;
  }
  .board-row .headsign {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .platform,
  .occupancy {
    font-size: 12px;
    opacity: 0.7;
  }
  .badge {
    display: inline-block;
    color: #fff;
    border-radius: 4px;
    padding: 1px 6px;
    font-size: 12px;
    font-weight: 500;
    margin-right: 4px;
  }
  .live-dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${z(f.green)};
    margin-left: 6px;
  }
  .scheduled {
    color: ${z(f.grey)};
    font-size: 12px;
    margin-left: 6px;
  }
  .disruption {
    margin-top: 8px;
    color: ${z(f.orange)};
    font-size: 13px;
  }
  .strip {
    display: flex;
    height: 14px;
    margin-top: 10px;
    border-radius: 4px;
    overflow: hidden;
    box-sizing: border-box;
  }
  .seg {
    min-width: 2px;
    box-sizing: border-box;
  }
  .leg-row {
    display: flex;
    gap: 6px;
    align-items: center;
    margin-top: 6px;
    font-size: 13px;
  }
  .map-tap,
  .journey-tap {
    cursor: pointer;
  }
  .view-toggle-row {
    display: flex;
    justify-content: flex-end;
  }
  .view-toggle {
    background: none;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    color: var(--primary-text-color);
    font-size: 11px;
    padding: 2px 8px;
    cursor: pointer;
  }
  svg.route {
    display: block;
    margin-top: 8px;
  }
  .answer-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .view-toggle {
    white-space: nowrap;
  }
  /* Live map view: smaller text so the map gets the space. */
  .compact .title {
    font-size: 14px;
    line-height: 1.25;
  }
  .compact .leave-main {
    font-size: 18px;
    margin-top: 2px;
  }
  .compact svg.route {
    margin-top: 4px;
  }
  .compact .gps-chip {
    font-size: 11px;
    margin-top: 0;
  }
  .gps-chip {
    display: inline-block;
    font-size: 12px;
    margin-top: 4px;
  }
  .struck {
    text-decoration: line-through;
  }
`;var on={on_time:{label:"On time",color:f.teal},cancelled:{label:"Cancelled",color:f.red},disrupted:{label:"Disrupted",color:f.orange},scheduled_only:{label:"Scheduled",color:f.grey},no_service:{label:"No service",color:f.grey},inactive:{label:"Inactive",color:f.grey}};function yt(n,e){return n==="late"?{label:`Late +${e??0} min`,color:f.red}:on[n]??{label:String(n??""),color:f.grey}}function $e(n){return!n||!Object.prototype.hasOwnProperty.call(Ie,n)?null:Ie[n]}var gt={train:"#e8731b",metro:"#0f8b8d",light_rail:"#b5233c",bus:"#1f6fb2",ferry:"#2b8a3e",coach:"#6b4fa0",school_bus:"#6b4fa0",on_demand:"#6b4fa0",other:"#5f6b7a",walk:"#5f6b7a"};function be(n){return n&&gt[n]||gt.other}function _t(n){let e=n?.trim().split(/\s+/)[0];return e||null}var ve=n=>n instanceof Date?n:new Date(n);function I(n,e){let t=ve(n).getTime()-e.getTime();return Number.isFinite(t)?Math.max(0,Math.floor(t/6e4)):0}function Je(n,e){let t=e.getTime()-ve(n).getTime();return Number.isFinite(t)?Math.max(0,Math.floor(t/1e3)):0}function $t(n,e){return Math.floor(Je(n,e)/60)}function bt(n){return n.locale?.time_zone==="server"?n.config?.time_zone:void 0}function A(n,e){let t={hour:"2-digit",minute:"2-digit"};e.locale?.time_format==="12"?t.hour12=!0:e.locale?.time_format==="24"&&(t.hour12=!1);let r=bt(e);return r&&(t.timeZone=r),new Intl.DateTimeFormat(e.locale?.language,t).format(ve(n))}function Be(n,e){return new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",...e?{timeZone:e}:{}}).format(n)}function an(n){let[e,t,r]=n.split("-").map(Number);return new Date(Date.UTC(e,t-1,r+1)).toISOString().slice(0,10)}function vt(n,e,t){let r=ve(n),s=bt(t),i=A(r,t),o=Be(r,s);return o===Be(e,s)?`today ${i}`:o===an(Be(e,s))?`tomorrow ${i}`:`${new Intl.DateTimeFormat(t.locale?.language,{weekday:"short",...s?{timeZone:s}:{}}).format(r)} ${i}`}function W(n){return n?c`<span class="live-dot" aria-label=${d.live}></span>`:c`<span class="scheduled">${d.scheduled}</span>`}function oe(n){let e=yt(n.status,n.delay_minutes);return c`<div class="header">
    <span class="title">${n.name}</span>
    <span class="chip" style="background:${e.color}">${e.label}</span>
  </div>`}function G(n){return(n?.legs??[]).some(e=>e&&e.mode!=="walk"&&e.is_cancelled===!0)}function xt(n){return(n?.legs??[]).find(t=>t&&t.mode!=="walk")?.is_realtime===!0}function ae(n,e,t=!1){let r=_t(e);return r?c`<span class="badge ${t?"struck":""}" style="background:${be(n)}">${r}</span>`:p}function ze(n){let e=(n??[]).filter(t=>t&&t.mode!=="walk").map(t=>ae(t.mode,t.line,!!t.is_cancelled));return c`${e}`}function Fe(n,e,t){return G(n)?c`<div class="option-row cancelled">
      ${ze(n.legs)}
      ${n.departure?c`<span class="struck">dep ${A(n.departure,t)}</span>`:p}
      <span class="cancelled-label" style="color:${f.red}">${d.cancelled}</span>
    </div>`:c`<div class="option-row">
    ${ze(n.legs)}
    ${n.departure?c`<span>dep ${A(n.departure,t)}</span>`:p}
    ${n.departure?c`<span>${I(n.departure,e)} min</span>`:p}
    ${W(xt(n))}
  </div>`}function Ve(n,e,t){return c`<div class="message">
    ${n.next_active?`${d.next} ${vt(n.next_active,e,t)}`:d.noUpcoming}
  </div>`}function ln(n,e){if(!n.leave_by)return p;let t=I(n.leave_by,e),r=n.walk_source==="location"?c`<div class="sub">${d.fromLocation}</div>`:p,s=t<1?c`<span class="leave-num" style="color:${f.red}">${d.run}</span>`:c`${d.leaveIn} <span class="leave-num" style=${t<3?`color:${f.orange}`:""}>${t}</span> min`;return c`<div class="leave-main">${s}</div>${r}`}function cn(n,e){let t=G(n);return c`<div class="option-main">
    ${ze(n.legs)}
    <span class=${t?"struck":""}>
      dep ${n.departure?A(n.departure,e):"\u2014"} → arr
      ${n.arrival?A(n.arrival,e):"\u2014"}
    </span>
    ${t?c`<span class="cancelled-label" style="color:${f.red}">${d.cancelled}</span>`:W(xt(n))}
  </div>`}function qe(n){let e=(n.alerts??[]).find(r=>r?.counts);if(!e)return p;let t=n.impact_minutes!=null&&n.impact_minutes>0?c` +${n.impact_minutes} min`:p;return c`<div class="disruption">${e.title}${t}</div>`}function le(n,e,t){return n.active===!1?Ve(n,e,t):c`<div class="message">${d.noServices}</div>`}function At(n,e,t){let r=oe(n),s=(n.options??[]).filter(Boolean);return n.active===!1||s.length===0?c`${r}${le(n,e,t)}`:c`${r}${G(s[0])?p:ln(n,e)}${cn(s[0],t)}
    ${s.slice(1,3).map(i=>Fe(i,e,t))}
    ${qe(n)}`}function un(n){let e=n?.trim();return e?/^[A-Za-z]{2,}\b/.test(e)?e:`Platform ${e}`:null}function pn(n,e){let t=n.is_cancelled===!0,r=un(n.platform),s=$e(n.occupancy),i=n.estimated??n.planned,o=i?I(i,e):null;return c`<div class="board-row">
    ${ae(n.mode,n.line,t)}
    <span class="headsign ${t?"struck":""}">${n.headsign??""}</span>
    ${r?c`<span class="platform">${r}</span>`:p}
    ${t?c`<span class="cancelled-label" style="color:${f.red}">${d.cancelled}</span>`:c`${o!=null?c`<span class="minutes">${o===0?"Now":`${o} min`}</span>`:p}
        ${W(!!n.is_realtime)}
        ${s?c`<span class="occupancy">${s}</span>`:p}`}
  </div>`}function dn(n){let e=Number(n);return Number.isFinite(e)&&e>=1?Math.min(20,Math.floor(e)):8}function St(n,e,t,r){let s=c`<div class="header"><span class="title">${n.stop?.name||n.name}</span></div>`,i=(n.departures??[]).filter(Boolean).slice(0,dn(r));return i.length===0?c`${s}<div class="message">${d.noDepartures}</div>`:c`${s}${i.map(o=>pn(o,e))}`}var kt=n=>{if(!n)return null;let e=new Date(n).getTime();return Number.isNaN(e)?null:e},wt=n=>kt(n.departure_estimated??n.departure_planned),hn=n=>kt(n.arrival_estimated??n.arrival_planned);function mn(n,e){let t=(n?.legs??[]).filter(Boolean),r=[];return t.forEach((s,i)=>{let o=wt(s),a=hn(s),l=o!=null&&a!=null?Math.max(0,(a-o)/6e4):0;r.push({kind:"leg",mode:s.mode,line:s.line??null,minutes:l,risky:!1});let u=t[i+1];if(!u)return;let h=wt(u);if(a==null||h==null)return;let m=(h-a)/6e4;m<=0||r.push({kind:"gap",mode:"",line:null,minutes:m,risky:s.mode!=="walk"&&u.mode!=="walk"&&m<e})}),r}function fn(n,e){let t=`flex-grow:${e};flex-basis:0;`;return n.kind==="gap"?t+(n.risky?`background:${f.red};`:"background:transparent;"):n.mode==="walk"?t+`background:${f.grey};border:1px dashed ${f.ink};`:t+`background:${be(n.mode)};`}function gn(n,e){let t=mn(n,e),r=t.reduce((s,i)=>s+i.minutes,0);return c`<div class="strip">
    ${t.map(s=>{let i=r>0?s.minutes:1,o=s.kind==="gap"?`seg gap${s.risky?" risky":""}`:`seg${s.mode==="walk"?" walk":""}`;return c`<div class=${o} style=${fn(s,i)}></div>`})}
  </div>`}function yn(n,e){let t=n.departure_estimated??n.departure_planned,r=n.arrival_estimated??n.arrival_planned,s=o=>o?A(o,e):"\u2014",i=$e(n.occupancy);return c`<div class="leg-row">
    ${ae(n.mode,n.line,!!n.is_cancelled)}
    <span class=${n.is_cancelled?"struck":""}>
      ${n.origin?.name??""} ${s(t)} → ${n.destination?.name??""} ${s(r)}
    </span>
    ${n.is_cancelled?c`<span class="cancelled-label" style="color:${f.red}">${d.cancelled}</span>`:c`${W(!!n.is_realtime)}${i?c`<span class="occupancy">${i}</span>`:p}`}
  </div>`}function Ye(n,e,t){let r=oe(n),s=(n.options??[]).filter(Boolean);if(n.active===!1||s.length===0)return c`${r}${le(n,e,t)}`;let i=s[0],o=(i.legs??[]).filter(a=>a&&a.mode!=="walk");return c`${r}${gn(i,n.min_transfer_minutes??0)}
    ${o.map(a=>yn(a,t))}
    ${s.slice(1,3).map(a=>Fe(a,e,t))}
    ${qe(n)}`}var ce=Math.PI/180,X=n=>Array.isArray(n)&&Number.isFinite(n[0])&&Number.isFinite(n[1]);function Et(n,e,t,r){let s=(n??[]).filter(X),i=e/2,o=t/2;if(s.length===0)return()=>[i,o];let a=s.reduce(($,E)=>$+E[0],0)/s.length,l=Math.cos(a*ce),u=$=>$*l,h=$=>-$,m=1/0,g=-1/0,y=1/0,b=-1/0;for(let[$,E]of s)m=Math.min(m,u(E)),g=Math.max(g,u(E)),y=Math.min(y,h($)),b=Math.max(b,h($));let T=g-m,O=b-y,C=Math.max(0,e-2*r),K=Math.max(0,t-2*r),B=[];if(T>0&&B.push(C/T),O>0&&B.push(K/O),B.length===0)return()=>[i,o];let M=Math.min(...B),J=r+(C-T*M)/2,Se=r+(K-O*M)/2;return($,E)=>!Number.isFinite($)||!Number.isFinite(E)?[i,o]:[J+(u(E)-m)*M,Se+(h($)-y)*M]}function Lt(n,e,t,r,s){let i=(n??[]).filter(X);if(i.length<2)return r;let o=Math.cos(i.reduce((g,y)=>g+y[0],0)/i.length*ce),a=i.map(g=>g[0]),l=i.map(g=>g[1]*o),u=Math.max(...l)-Math.min(...l),h=Math.max(...a)-Math.min(...a);if(u<=0)return s;let m=Math.round((e-2*t)*h/u+2*t);return Math.min(s,Math.max(r,m))}function Rt(n,e){let t=n??[],r=e+1<t.length?t[e]:t[e-1],s=e+1<t.length?t[e+1]:t[e];if(!X(r)||!X(s))return null;let i=s[0]-r[0],o=(s[1]-r[1])*Math.cos(r[0]*ce);return o===0&&i===0?null:(Math.atan2(o,i)/ce+360)%360}function Ct(n,e){let t=Math.abs(((n-e)%360+360)%360);return t>180?360-t:t}function xe(n,e){let t=n??[];if(!X(e))return 0;let r=Math.cos(e[0]*ce),s=0,i=1/0;return t.forEach((o,a)=>{if(!X(o))return;let l=o[0]-e[0],u=(o[1]-e[1])*r,h=u*u+l*l;h<i&&(i=h,s=a)}),s}function Mt(n,e,t){let r=Math.max(0,(n?.length??0)-1),s=a=>Math.min(r,Math.max(0,Math.round(a))),i=s(Number.isFinite(t)?t:0);if(e==null||!Number.isFinite(e))return{travelled:null,approach:null,rest:[0,r]};let o=s(e);return o<i?{travelled:[0,o],approach:[o,i],rest:[i,r]}:{travelled:[0,o],approach:null,rest:[Math.max(o,i),r]}}var _n=n=>typeof n=="number"&&Number.isFinite(n);function $n(n){let e=(n?.legs??[]).find(s=>s&&s.mode!=="walk");if(!e?.departure_planned||!e.departure_estimated)return null;let t=new Date(e.departure_estimated).getTime()-new Date(e.departure_planned).getTime();if(!Number.isFinite(t))return null;let r=Math.round(t/6e4);return r>=1?r:null}function Dt(n,e,t){let r=n.tracking;if(r?.boarded)return{text:r.arrival?`${d.onBoard} \xB7 ${d.arrive} ${A(r.arrival,t)}`:d.onBoard,cancelled:!1};let s=(n.options??[]).filter(Boolean),i,o;if(r)o=s.find(l=>(l.legs??[]).some(u=>u&&u.mode!=="walk"&&u.realtime_trip_id===r.trip_id))??s.find(l=>l.departure),i=r.departure??o?.departure??null;else{let l=s.filter(u=>u.departure);if(G(s[0]))return{text:d.cancelled,cancelled:!0};if(o=l.find(u=>!G(u)),i=o?.departure??null,!i&&l.length>0)return{text:d.cancelled,cancelled:!0}}if(!i)return null;let a=r&&_n(r.stops_away)?` \xB7 ${r.stops_away} ${d.stopsAway}`:"";return{text:`${I(i,e)} min${a}`,cancelled:!1,late:$n(o)}}var ue=320,bn=160,vn=320,Tt=12,xn="5 4",An=4.5,Sn=10,wn=100,kn=60,En=180,_=n=>typeof n=="number"&&Number.isFinite(n);function Ln(n,e,t,r){let s=Dt(n,e,t);if(!s)return c`${le(n,e,t)}${Nt(r)}`;let i=s.cancelled?c`<div class="answer leave-main" style="color:${f.red}">${s.text}</div>`:c`<div class="answer leave-main">${s.text}${s.late?c`<span class="late" style="color:${f.red}"> · ${s.late} ${d.minLate}</span>`:p}</div>`;return c`<div class="answer-row">${i}${r}</div>`}var Nt=n=>n===p?p:c`<div class="view-toggle-row">${n}</div>`,Ot=n=>c`<div class="message map-note">${n}</div>`;function We(n,e,t,r,s,i,o){if(!e)return p;let a=n.slice(e[0],e[1]+1);return a.length<2?p:x`<polyline class=${t} points=${a.map(l=>l.join(",")).join(" ")}
    fill="none" stroke=${r} stroke-width=${s} stroke-linecap="round"
    stroke-linejoin="round" stroke-dasharray=${i?xn:p}
    opacity=${o??p}></polyline>`}function Rn(n,e,t){if(!n.updated||!Number.isFinite(new Date(n.updated).getTime()))return{chip:p,stale:!1};let r=Je(n.updated,e);return r>=En?{chip:c`<span class="gps-chip" style="color:${f.red}">${d.lastSeen} ${A(n.updated,t)}</span>`,stale:!0}:r>=kn?{chip:c`<span class="gps-chip" style="color:${f.grey}">${d.gps} ${$t(n.updated,e)} ${d.minAgo}</span>`,stale:!1}:{chip:c`<span class="gps-chip" style="color:var(--primary-text-color)">${d.gps} ${r} ${d.secAgo}</span>`,stale:!1}}function Cn([n,e],t,r){let s=_(t)?x`<polygon class="bus-arrow" points="${n},${e-11} ${n-3.5},${e-6} ${n+3.5},${e-6}"
        fill=${f.red} transform="rotate(${t} ${n} ${e})"></polygon>`:p,i=r?x`<circle class="bus hollow" cx=${n} cy=${e} r="5" fill="none" stroke=${f.red} stroke-width="2"></circle>`:x`<circle class="bus" cx=${n} cy=${e} r="5" fill=${f.red}></circle>`;return x`${s}${i}`}function Mn(n){return Math.min(ue-30,Math.max(30,n))}function Dn(n,e,t){return n.map((r,s)=>{if(!_(r.latitude)||!_(r.longitude))return p;let[i,o]=t(r.latitude,r.longitude);return s===e?x`<rect class="origin-stop" x=${i-3.5} y=${o-3.5} width="7" height="7" fill=${f.orange}></rect>`:s!==0&&s!==n.length-1?p:x`<circle class="stop" cx=${i} cy=${o} r="2.5" fill="var(--card-background-color, #fff)" stroke=${f.ink} stroke-width="1.2"></circle>`})}function Tn(n,e,t){let r=[...new Set([e,0,n.length-1])].filter(i=>i>=0&&i<n.length),s=[];return r.map(i=>{let o=n[i];if(!_(o.latitude)||!_(o.longitude))return p;let[a,l]=t(o.latitude,o.longitude),u=o.name??"",h=Mn(a),m=l>24?l-7:l+14,g=u.length*An;return s.some(y=>Math.abs(y.x-h)<(y.w+g)/2&&Math.abs(y.y-m)<Sn)?p:(s.push({x:h,y:m,w:g}),x`<text class="stop-label" x=${h} y=${m}
      text-anchor="middle" font-size="9" fill="var(--secondary-text-color)" opacity="0.7">${u}</text>`)})}function On(n,e,t,r){return n.map(s=>{let i=xe(e,[s.latitude,s.longitude]),o=Rt(e,i);if(_(s.bearing)&&o!==null&&Ct(s.bearing,o)>wn)return p;let[a,l]=r(s.latitude,s.longitude);return i>t?x`<circle class="other-bus departed" cx=${a} cy=${l} r="4"
          fill="var(--card-background-color, #fff)" stroke=${f.grey} stroke-width="2"></circle>`:x`<circle class="other-bus" cx=${a} cy=${l} r="3.5" fill=${f.grey}></circle>`})}function Pt(n,e,t,r=p){let s=oe(n);if(n.active===!1)return c`${s}${Nt(r)}${Ve(n,e,t)}`;let i=Ln(n,e,t,r);if(!(n.capabilities??[]).includes("vehicle_positions"))return c`${s}${i}${Ot(d.liveUnavailable)}`;let o=n.geometry,a=(Array.isArray(o?.points)?o.points:[]).filter(v=>Array.isArray(v)&&_(v[0])&&_(v[1]));if(!o||a.length<2)return c`${s}${i}${Ot(d.routeUnavailable)}`;let l=n.tracking??null,u=l?.vehicle&&_(l.vehicle.latitude)&&_(l.vehicle.longitude)?l.vehicle:null,h=(Array.isArray(l?.others)?l.others:[]).filter(v=>!!v&&_(v.latitude)&&_(v.longitude)),m=[...a,...u?[[u.latitude,u.longitude]]:[],...h.map(v=>[v.latitude,v.longitude])],g=Lt(m,ue,Tt,bn,vn),y=Et(m,ue,g,Tt),b=a.map(([v,It])=>y(v,It)),T=(Array.isArray(o.stops)?o.stops:[]).filter(Boolean),O=_(o.origin_index)?o.origin_index:-1,C=T[O],K=C&&_(C.latitude)&&_(C.longitude)?xe(a,[C.latitude,C.longitude]):0,B=u?xe(a,[u.latitude,u.longitude]):null,M=Mt(a,B,K),J=!!o.approximate,Se=Dn(T,O,y),$=Tn(T,O,y),E=On(h,a,K,y),Ge=u?Rn(u,e,t):{chip:p,stale:!1},jt=u?Cn(y(u.latitude,u.longitude),u.bearing??null,Ge.stale):p,Ut=J?x`<text class="approx-label" x=${ue-4} y=${g-4} text-anchor="end" font-size="9"
        fill="var(--secondary-text-color)">${d.approximate}</text>`:p;return c`${s}${i}
    <svg class="route" viewBox="0 0 ${ue} ${g}" width="100%" role="img" aria-label=${n.name??""}>
      ${We(b,M.travelled,"travelled",f.ink,2,J,.3)}
      ${We(b,M.rest,"rest",f.ink,2,J)}
      ${We(b,M.approach,"approach",f.orange,4,J)}
      ${Se}${$}${E}${jt}${Ut}
    </svg>
    ${u?Ge.chip:p}`}function Ht(n){let e=n.find(s=>s.active);if(e)return e;let t=s=>{let i=s.next_active?Date.parse(s.next_active):NaN;return Number.isNaN(i)?1/0:i},r=null;for(let s of n)(r===null||t(s)<t(r))&&(r=s);return r}var Ae=class{constructor(e,t,r,s){this._fetch=e;this._intervalMs=t;this._onData=r;this._onError=s;this._inFlight=!1;this._running=!1;this._visible=()=>document.visibilityState==="visible";this._onVisibility=()=>{!this._running||!this._visible()||(this._timer!==void 0&&clearInterval(this._timer),this._timerStart(),this._tick())}}start(){this._running||(this._running=!0,document.addEventListener("visibilitychange",this._onVisibility),this._timerStart(),this._visible()&&this._tick())}stop(){this._running=!1,document.removeEventListener("visibilitychange",this._onVisibility),this._timer!==void 0&&clearInterval(this._timer),this._timer=void 0}_timerStart(){this._timer=setInterval(()=>{this._visible()&&this._tick()},this._intervalMs)}async _tick(){if(!this._inFlight){this._inFlight=!0;try{let e=await this._fetch();this._running&&this._onData(e)}catch(e){this._running&&this._onError(e)}finally{this._inFlight=!1}}}};var Nn=2e4,Pn=3e4,Hn={leave_by:3,journey:4,board:4,map:6},R=class extends w{constructor(){super(...arguments);this._subs={};this._now=new Date;this._showJourney=!1;this._pollers=new Map;this._toggleMap=()=>{this._showJourney=!this._showJourney}}connectedCallback(){super.connectedCallback(),this._startPolling()}disconnectedCallback(){super.disconnectedCallback(),this._stopPolling()}updated(t){t.has("hass")&&this.toggleAttribute("dark",!!this.hass?.themes?.darkMode),t.has("hass")&&this.isConnected&&this._pollers.size===0&&this._startPolling()}_ids(){let t=this._config;return t?t.layout==="board"?t.board?[t.board]:[]:[...new Set(t.journeys??[])].slice(0,2):[]}_patch(t,r){let s=this._subs[t]??{error:!1,removed:!1};this._subs={...this._subs,[t]:{...s,...r}}}_startPolling(){if(!this.isConnected||!this.hass||!this._config)return;this._stopPolling();let t=this._config.layout==="board"?Pn:Nn;this._unsubscribeClock=mt(r=>{this._now=r});for(let r of this._ids()){let s=new Ae(()=>this.hass.callWS({type:"transit_commute/details",subentry_id:r}),t,i=>this._patch(r,{data:i,error:!1,removed:!1}),i=>{i?.code==="not_found"?(this._patch(r,{removed:!0,error:!1}),s.stop()):this._patch(r,{error:!0})});this._pollers.set(r,s),s.start()}}_stopPolling(){for(let t of this._pollers.values())t.stop();this._pollers.clear(),this._unsubscribeClock?.(),this._unsubscribeClock=void 0}setConfig(t){let r=t?.layout??"leave_by";if(r==="board"){if(!t.board)throw new Error(d.chooseBoard)}else if(!t?.journeys||t.journeys.length===0)throw new Error(d.chooseJourney);this._config={...t,layout:r},this._subs={},this._showJourney=!1,this.isConnected&&this._startPolling()}getCardSize(){return Hn[this._config?.layout??"leave_by"]??3}static async getStubConfig(t){let r=[];try{r=(await t.callWS({type:"transit_commute/list"}))?.items??[]}catch{r=[]}let s=r.find(a=>a.type==="journey");if(!s){let a=r.find(l=>l.type==="board");return a?{layout:"board",board:a.subentry_id}:{layout:"leave_by",journeys:[]}}let i=[s.subentry_id],o=s.pair_id?r.find(a=>a.type==="journey"&&a.pair_id===s.pair_id&&a!==s):void 0;return o&&i.push(o.subentry_id),{layout:"leave_by",journeys:i}}static getConfigElement(){return document.createElement("transit-commute-card-editor")}_toggleButton(t){return c`<button
      type="button"
      class="view-toggle"
      @click=${r=>{r.stopPropagation(),this._toggleMap()}}
    >${t}</button>`}_tappable(t,r,s){return c`<div class="view-toggle-row">
        <button type="button" class="view-toggle" @click=${this._toggleMap}>${r}</button>
      </div>
      <div class=${t} @click=${this._toggleMap}>${s}</div>`}_renderJourney(t,r,s){switch(this._config?.layout){case"journey":return Ye(t,r,s);case"map":return this._showJourney?this._tappable("journey-tap",d.showMap,Ye(t,r,s)):c`<div class="map-tap compact" @click=${this._toggleMap}>
              ${Pt(t,r,s,this._toggleButton(d.showJourney))}
            </div>`;default:return At(t,r,s)}}_renderBoard(t,r,s){return St(t,r,s,this._config?.max_departures??8)}_body(){let t=this._config,r=this._ids(),s=r.map(h=>this._subs[h]).filter(h=>!!h),i=s.filter(h=>!h.removed);if(r.length>0&&s.length===r.length&&i.length===0)return c`<div class="message">${d.removed}</div>`;let o=i.some(h=>h.error),a=o?c`<span class="chip" style="background:${f.grey}">${d.connectionLost}</span>`:p,l=this.hass,u;try{if(l)if(t.layout==="board"){let h=i[0]?.data;h&&h.type==="board"&&(u=this._renderBoard(h,this._now,l))}else{let h=i.map(g=>g.data).filter(g=>!!g&&g.type==="journey"),m=Ht(h);m&&(u=this._renderJourney(m,this._now,l))}}catch{u=void 0}if(!u){let h=o?d.unreachable:d.loading;return c`<div class="title">${d.title}</div><div class="message">${h}</div>`}return c`${a}${u}`}render(){return this._config?c`<ha-card>${this._body()}</ha-card>`:p}};R.styles=ft,S([ge({attribute:!1})],R.prototype,"hass",2),S([k()],R.prototype,"_config",2),S([k()],R.prototype,"_subs",2),S([k()],R.prototype,"_now",2),S([k()],R.prototype,"_showJourney",2);customElements.get("transit-commute-card")||customElements.define("transit-commute-card",R);window.customCards=window.customCards||[];window.customCards.some(n=>n.type==="transit-commute-card")||window.customCards.push({type:"transit-commute-card",name:"Transit Commute",description:"Leave-by, journey, departure board and live map",preview:!0});export{R as TransitCommuteCard};
