var Be=Object.defineProperty;var Je=Object.getOwnPropertyDescriptor;var A=(n,t,e,r)=>{for(var s=r>1?void 0:r?Je(t,e):t,i=n.length-1,o;i>=0;i--)(o=n[i])&&(s=(r?o(t,e,s):o(s))||s);return r&&s&&Be(t,e,s),s};var dt=globalThis,ht=dt.ShadowRoot&&(dt.ShadyCSS===void 0||dt.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,kt=Symbol(),te=new WeakMap,Q=class{constructor(t,e,r){if(this._$cssResult$=!0,r!==kt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(ht&&t===void 0){let r=e!==void 0&&e.length===1;r&&(t=te.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),r&&te.set(e,t))}return t}toString(){return this.cssText}},V=n=>new Q(typeof n=="string"?n:n+"",void 0,kt),Et=(n,...t)=>{let e=n.length===1?n[0]:t.reduce((r,s,i)=>r+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+n[i+1],n[0]);return new Q(e,n,kt)},ee=(n,t)=>{if(ht)n.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let r=document.createElement("style"),s=dt.litNonce;s!==void 0&&r.setAttribute("nonce",s),r.textContent=e.cssText,n.appendChild(r)}},Lt=ht?n=>n:n=>n instanceof CSSStyleSheet?(t=>{let e="";for(let r of t.cssRules)e+=r.cssText;return V(e)})(n):n;var{is:ze,defineProperty:Fe,getOwnPropertyDescriptor:qe,getOwnPropertyNames:Ve,getOwnPropertySymbols:Ye,getPrototypeOf:We}=Object,mt=globalThis,ne=mt.trustedTypes,Xe=ne?ne.emptyScript:"",Ge=mt.reactiveElementPolyfillSupport,tt=(n,t)=>n,et={toAttribute(n,t){switch(t){case Boolean:n=n?Xe:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,t){let e=n;switch(t){case Boolean:e=n!==null;break;case Number:e=n===null?null:Number(n);break;case Object:case Array:try{e=JSON.parse(n)}catch{e=null}}return e}},ft=(n,t)=>!ze(n,t),re={attribute:!0,type:String,converter:et,reflect:!1,useDefault:!1,hasChanged:ft};Symbol.metadata??=Symbol("metadata"),mt.litPropertyMetadata??=new WeakMap;var C=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=re){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let r=Symbol(),s=this.getPropertyDescriptor(t,r,e);s!==void 0&&Fe(this.prototype,t,s)}}static getPropertyDescriptor(t,e,r){let{get:s,set:i}=qe(this.prototype,t)??{get(){return this[e]},set(o){this[e]=o}};return{get:s,set(o){let a=s?.call(this);i?.call(this,o),this.requestUpdate(t,a,r)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??re}static _$Ei(){if(this.hasOwnProperty(tt("elementProperties")))return;let t=We(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(tt("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(tt("properties"))){let e=this.properties,r=[...Ve(e),...Ye(e)];for(let s of r)this.createProperty(s,e[s])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[r,s]of e)this.elementProperties.set(r,s)}this._$Eh=new Map;for(let[e,r]of this.elementProperties){let s=this._$Eu(e,r);s!==void 0&&this._$Eh.set(s,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let r=new Set(t.flat(1/0).reverse());for(let s of r)e.unshift(Lt(s))}else t!==void 0&&e.push(Lt(t));return e}static _$Eu(t,e){let r=e.attribute;return r===!1?void 0:typeof r=="string"?r:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let r of e.keys())this.hasOwnProperty(r)&&(t.set(r,this[r]),delete this[r]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return ee(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,r){this._$AK(t,r)}_$ET(t,e){let r=this.constructor.elementProperties.get(t),s=this.constructor._$Eu(t,r);if(s!==void 0&&r.reflect===!0){let i=(r.converter?.toAttribute!==void 0?r.converter:et).toAttribute(e,r.type);this._$Em=t,i==null?this.removeAttribute(s):this.setAttribute(s,i),this._$Em=null}}_$AK(t,e){let r=this.constructor,s=r._$Eh.get(t);if(s!==void 0&&this._$Em!==s){let i=r.getPropertyOptions(s),o=typeof i.converter=="function"?{fromAttribute:i.converter}:i.converter?.fromAttribute!==void 0?i.converter:et;this._$Em=s;let a=o.fromAttribute(e,i.type);this[s]=a??this._$Ej?.get(s)??a,this._$Em=null}}requestUpdate(t,e,r,s=!1,i){if(t!==void 0){let o=this.constructor;if(s===!1&&(i=this[t]),r??=o.getPropertyOptions(t),!((r.hasChanged??ft)(i,e)||r.useDefault&&r.reflect&&i===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,r))))return;this.C(t,e,r)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:r,reflect:s,wrapped:i},o){r&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??e??this[t]),i!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||r||(e=void 0),this._$AL.set(t,e)),s===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,i]of this._$Ep)this[s]=i;this._$Ep=void 0}let r=this.constructor.elementProperties;if(r.size>0)for(let[s,i]of r){let{wrapped:o}=i,a=this[s];o!==!0||this._$AL.has(s)||a===void 0||this.C(s,void 0,i,a)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(r=>r.hostUpdate?.()),this.update(e)):this._$EM()}catch(r){throw t=!1,this._$EM(),r}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};C.elementStyles=[],C.shadowRootOptions={mode:"open"},C[tt("elementProperties")]=new Map,C[tt("finalized")]=new Map,Ge?.({ReactiveElement:C}),(mt.reactiveElementVersions??=[]).push("2.1.2");var Nt=globalThis,se=n=>n,gt=Nt.trustedTypes,ie=gt?gt.createPolicy("lit-html",{createHTML:n=>n}):void 0,pe="$lit$",O=`lit$${Math.random().toFixed(9).slice(2)}$`,de="?"+O,Ke=`<${de}>`,j=document,rt=()=>j.createComment(""),st=n=>n===null||typeof n!="object"&&typeof n!="function",Pt=Array.isArray,Ze=n=>Pt(n)||typeof n?.[Symbol.iterator]=="function",Rt=`[ 	
\f\r]`,nt=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,oe=/-->/g,ae=/>/g,P=RegExp(`>|${Rt}(?:([^\\s"'>=/]+)(${Rt}*=${Rt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),le=/'/g,ce=/"/g,he=/^(?:script|style|textarea|title)$/i,Ht=n=>(t,...e)=>({_$litType$:n,strings:t,values:e}),c=Ht(1),S=Ht(2),Pn=Ht(3),U=Symbol.for("lit-noChange"),d=Symbol.for("lit-nothing"),ue=new WeakMap,H=j.createTreeWalker(j,129);function me(n,t){if(!Pt(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return ie!==void 0?ie.createHTML(t):t}var Qe=(n,t)=>{let e=n.length-1,r=[],s,i=t===2?"<svg>":t===3?"<math>":"",o=nt;for(let a=0;a<e;a++){let l=n[a],u,h,m=-1,g=0;for(;g<l.length&&(o.lastIndex=g,h=o.exec(l),h!==null);)g=o.lastIndex,o===nt?h[1]==="!--"?o=oe:h[1]!==void 0?o=ae:h[2]!==void 0?(he.test(h[2])&&(s=RegExp("</"+h[2],"g")),o=P):h[3]!==void 0&&(o=P):o===P?h[0]===">"?(o=s??nt,m=-1):h[1]===void 0?m=-2:(m=o.lastIndex-h[2].length,u=h[1],o=h[3]===void 0?P:h[3]==='"'?ce:le):o===ce||o===le?o=P:o===oe||o===ae?o=nt:(o=P,s=void 0);let _=o===P&&n[a+1].startsWith("/>")?" ":"";i+=o===nt?l+Ke:m>=0?(r.push(u),l.slice(0,m)+pe+l.slice(m)+O+_):l+O+(m===-2?a:_)}return[me(n,i+(n[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),r]},it=class n{constructor({strings:t,_$litType$:e},r){let s;this.parts=[];let i=0,o=0,a=t.length-1,l=this.parts,[u,h]=Qe(t,e);if(this.el=n.createElement(u,r),H.currentNode=this.el.content,e===2||e===3){let m=this.el.content.firstChild;m.replaceWith(...m.childNodes)}for(;(s=H.nextNode())!==null&&l.length<a;){if(s.nodeType===1){if(s.hasAttributes())for(let m of s.getAttributeNames())if(m.endsWith(pe)){let g=h[o++],_=s.getAttribute(m).split(O),b=/([.?@])?(.*)/.exec(g);l.push({type:1,index:i,name:b[2],strings:_,ctor:b[1]==="."?Mt:b[1]==="?"?Tt:b[1]==="@"?Dt:W}),s.removeAttribute(m)}else m.startsWith(O)&&(l.push({type:6,index:i}),s.removeAttribute(m));if(he.test(s.tagName)){let m=s.textContent.split(O),g=m.length-1;if(g>0){s.textContent=gt?gt.emptyScript:"";for(let _=0;_<g;_++)s.append(m[_],rt()),H.nextNode(),l.push({type:2,index:++i});s.append(m[g],rt())}}}else if(s.nodeType===8)if(s.data===de)l.push({type:2,index:i});else{let m=-1;for(;(m=s.data.indexOf(O,m+1))!==-1;)l.push({type:7,index:i}),m+=O.length-1}i++}}static createElement(t,e){let r=j.createElement("template");return r.innerHTML=t,r}};function Y(n,t,e=n,r){if(t===U)return t;let s=r!==void 0?e._$Co?.[r]:e._$Cl,i=st(t)?void 0:t._$litDirective$;return s?.constructor!==i&&(s?._$AO?.(!1),i===void 0?s=void 0:(s=new i(n),s._$AT(n,e,r)),r!==void 0?(e._$Co??=[])[r]=s:e._$Cl=s),s!==void 0&&(t=Y(n,s._$AS(n,t.values),s,r)),t}var Ct=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:r}=this._$AD,s=(t?.creationScope??j).importNode(e,!0);H.currentNode=s;let i=H.nextNode(),o=0,a=0,l=r[0];for(;l!==void 0;){if(o===l.index){let u;l.type===2?u=new ot(i,i.nextSibling,this,t):l.type===1?u=new l.ctor(i,l.name,l.strings,this,t):l.type===6&&(u=new Ot(i,this,t)),this._$AV.push(u),l=r[++a]}o!==l?.index&&(i=H.nextNode(),o++)}return H.currentNode=j,s}p(t){let e=0;for(let r of this._$AV)r!==void 0&&(r.strings!==void 0?(r._$AI(t,r,e),e+=r.strings.length-2):r._$AI(t[e])),e++}},ot=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,r,s){this.type=2,this._$AH=d,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=r,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=Y(this,t,e),st(t)?t===d||t==null||t===""?(this._$AH!==d&&this._$AR(),this._$AH=d):t!==this._$AH&&t!==U&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Ze(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==d&&st(this._$AH)?this._$AA.nextSibling.data=t:this.T(j.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:r}=t,s=typeof r=="number"?this._$AC(t):(r.el===void 0&&(r.el=it.createElement(me(r.h,r.h[0]),this.options)),r);if(this._$AH?._$AD===s)this._$AH.p(e);else{let i=new Ct(s,this),o=i.u(this.options);i.p(e),this.T(o),this._$AH=i}}_$AC(t){let e=ue.get(t.strings);return e===void 0&&ue.set(t.strings,e=new it(t)),e}k(t){Pt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,r,s=0;for(let i of t)s===e.length?e.push(r=new n(this.O(rt()),this.O(rt()),this,this.options)):r=e[s],r._$AI(i),s++;s<e.length&&(this._$AR(r&&r._$AB.nextSibling,s),e.length=s)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let r=se(t).nextSibling;se(t).remove(),t=r}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},W=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,r,s,i){this.type=1,this._$AH=d,this._$AN=void 0,this.element=t,this.name=e,this._$AM=s,this.options=i,r.length>2||r[0]!==""||r[1]!==""?(this._$AH=Array(r.length-1).fill(new String),this.strings=r):this._$AH=d}_$AI(t,e=this,r,s){let i=this.strings,o=!1;if(i===void 0)t=Y(this,t,e,0),o=!st(t)||t!==this._$AH&&t!==U,o&&(this._$AH=t);else{let a=t,l,u;for(t=i[0],l=0;l<i.length-1;l++)u=Y(this,a[r+l],e,l),u===U&&(u=this._$AH[l]),o||=!st(u)||u!==this._$AH[l],u===d?t=d:t!==d&&(t+=(u??"")+i[l+1]),this._$AH[l]=u}o&&!s&&this.j(t)}j(t){t===d?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},Mt=class extends W{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===d?void 0:t}},Tt=class extends W{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==d)}},Dt=class extends W{constructor(t,e,r,s,i){super(t,e,r,s,i),this.type=5}_$AI(t,e=this){if((t=Y(this,t,e,0)??d)===U)return;let r=this._$AH,s=t===d&&r!==d||t.capture!==r.capture||t.once!==r.once||t.passive!==r.passive,i=t!==d&&(r===d||s);s&&this.element.removeEventListener(this.name,this,r),i&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},Ot=class{constructor(t,e,r){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=r}get _$AU(){return this._$AM._$AU}_$AI(t){Y(this,t)}};var tn=Nt.litHtmlPolyfillSupport;tn?.(it,ot),(Nt.litHtmlVersions??=[]).push("3.3.3");var fe=(n,t,e)=>{let r=e?.renderBefore??t,s=r._$litPart$;if(s===void 0){let i=e?.renderBefore??null;r._$litPart$=s=new ot(t.insertBefore(rt(),i),i,void 0,e??{})}return s._$AI(n),s};var jt=globalThis,E=class extends C{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=fe(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return U}};E._$litElement$=!0,E.finalized=!0,jt.litElementHydrateSupport?.({LitElement:E});var en=jt.litElementPolyfillSupport;en?.({LitElement:E});(jt.litElementVersions??=[]).push("4.2.2");var nn={attribute:!0,type:String,converter:et,reflect:!1,hasChanged:ft},rn=(n=nn,t,e)=>{let{kind:r,metadata:s}=e,i=globalThis.litPropertyMetadata.get(s);if(i===void 0&&globalThis.litPropertyMetadata.set(s,i=new Map),r==="setter"&&((n=Object.create(n)).wrapped=!0),i.set(e.name,n),r==="accessor"){let{name:o}=e;return{set(a){let l=t.get.call(this);t.set.call(this,a),this.requestUpdate(o,l,n,!0,a)},init(a){return a!==void 0&&this.C(o,void 0,n,a),a}}}if(r==="setter"){let{name:o}=e;return function(a){let l=this[o];t.call(this,a),this.requestUpdate(o,l,n,!0,a)}}throw Error("Unsupported decorator location: "+r)};function yt(n){return(t,e)=>typeof e=="object"?rn(n,t,e):((r,s,i)=>{let o=s.hasOwnProperty(i);return s.constructor.createProperty(i,r),o?Object.getOwnPropertyDescriptor(s,i):void 0})(n,t,e)}function L(n){return yt({...n,state:!0,attribute:!1})}var X=new Set,$t=new Date,G;function ye(){$t=new Date;for(let n of[...X])n($t)}function Ut(){G!==void 0&&clearTimeout(G),G=void 0}function It(){Ut(),!(X.size===0||document.visibilityState!=="visible")&&(G=setTimeout(()=>{G=void 0,document.visibilityState==="visible"&&(ye(),It())},15e3-Date.now()%15e3))}function ge(){document.visibilityState==="visible"?(ye(),It()):Ut()}function _e(n){return X.size===0&&($t=new Date,document.addEventListener("visibilitychange",ge)),X.add(n),n($t),G===void 0&&It(),()=>{!X.delete(n)||X.size>0||(document.removeEventListener("visibilitychange",ge),Ut())}}var p={title:"Transit Commute",loading:"Loading\u2026",chooseJourney:"Choose a journey",chooseBoard:"Choose a stop board",removed:"This journey or stop board was removed. Edit the card to choose another.",unreachable:"Can't reach Transit Commute",connectionLost:"Connection lost",scheduled:"scheduled",cancelled:"Cancelled",leaveIn:"Leave in",run:"Run",fromLocation:"from your location",next:"Next:",noUpcoming:"No upcoming window",noServices:"No services found",live:"live",noDepartures:"No departures in the next hour",liveUnavailable:"Live position unavailable",routeUnavailable:"Route not available yet",liveFrom:"Live position shows from 30 min before departure",approximate:"approximate",onBoard:"On board",arrive:"arrive",stopsAway:"stops away",gps:"GPS",secAgo:"s ago",minAgo:"min ago",lastSeen:"last seen",showJourney:"Show journey details",showMap:"Show live map",editorEmpty:"Add a journey or stop board in Settings \u2192 Devices & services \u2192 Transit Commute first.",editorLayout:"Layout",editorJourney:"Journey",editorReturn:"Return trip",editorSelect:"Select\u2026",editorNone:"None",editorBoard:"Stop board",editorMax:"Max departures",layoutLeaveBy:"Leave by",layoutJourney:"Journey",layoutBoard:"Departure board",layoutMap:"Live map"},Bt={MANY_SEATS:"Many seats",FEW_SEATS:"Few seats",STANDING_ONLY:"Standing only",FULL:"Full"};var sn=[["leave_by",p.layoutLeaveBy],["journey",p.layoutJourney],["board",p.layoutBoard],["map",p.layoutMap]],I=class extends E{constructor(){super(...arguments);this._config={layout:"leave_by"};this._items=[];this._loaded=!1;this._fetched=!1}set hass(e){this._hass=e,!this._fetched&&(this._fetched=!0,e.callWS({type:"transit_commute/list"}).then(r=>{this._items=r?.items??[],this._loaded=!0}).catch(r=>{this._error=String(r?.message??r??""),this._loaded=!0}))}get hass(){return this._hass}setConfig(e){this._config={...e,layout:e?.layout??"leave_by"}}_journeys(){return this._items.filter(e=>e.type==="journey")}_partner(e){let r=this._items.find(s=>s.subentry_id===e);if(r?.pair_id)return this._journeys().find(s=>s.pair_id===r.pair_id&&s.subentry_id!==e)?.subentry_id}_emit(e){this._config=e,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:e},bubbles:!0,composed:!0}))}_onLayout(e){let r=e.target.value,{journeys:s,board:i,max_departures:o,...a}=this._config;if(r==="board"){let l=this._items.find(u=>u.type==="board")?.subentry_id;this._emit({...a,layout:r,board:i??l,max_departures:o??8})}else{let l=this._journeys()[0]?.subentry_id,u=s?.length?s:l?[l,this._partner(l)]:[];this._emit({...a,layout:r,journeys:u.filter(h=>!!h)})}}_onJourney(e){let r=e.target.value,s=this._partner(r);this._emit({...this._config,journeys:s?[r,s]:[r]})}_onReturn(e){let r=e.target.value,s=this._config.journeys?.[0];s&&this._emit({...this._config,journeys:r?[s,r]:[s]})}_onBoard(e){this._emit({...this._config,board:e.target.value})}_onMax(e){let r=Math.round(Number(e.target.value));Number.isFinite(r)&&this._emit({...this._config,max_departures:Math.min(20,Math.max(1,r))})}_options(e,r,s=!0){let i=e.some(a=>a.subentry_id===r);return[...s&&!i?[c`<option value="" disabled selected>${p.editorSelect}</option>`]:[],...e.map(a=>c`<option value=${a.subentry_id} ?selected=${a.subentry_id===r}>
        ${a.title}
      </option>`)]}render(){let e=this._config;if(!this._loaded)return c`<div class="empty">${p.loading}</div>`;if(this._error!==void 0||this._items.length===0)return c`<div class="empty">${p.editorEmpty}</div>
        ${this._error?c`<div class="err">${this._error}</div>`:d}${this._style()}`;let r=this._journeys(),s=e.journeys?.[0],i=e.journeys?.[1],o=r.filter(l=>l.subentry_id!==s),a=e.layout==="board";return c`${this._style()}
      <label>${p.editorLayout}
        <select data-field="layout" @change=${this._onLayout}>
          ${sn.map(([l,u])=>c`<option value=${l} ?selected=${l===e.layout}>${u}</option>`)}
        </select>
      </label>
      ${a?c`<label>${p.editorBoard}
              <select data-field="board" @change=${this._onBoard}>
                ${this._options(this._items.filter(l=>l.type==="board"),e.board)}
              </select>
            </label>
            <label>${p.editorMax}
              <input
                data-field="max_departures"
                type="number"
                min="1"
                max="20"
                .value=${String(e.max_departures??8)}
                @change=${this._onMax}
              />
            </label>`:c`<label>${p.editorJourney}
              <select data-field="journey" @change=${this._onJourney}>
                ${this._options(r,s)}
              </select>
            </label>
            <label>${p.editorReturn}
              <select data-field="return" @change=${this._onReturn}>
                <option value="" ?selected=${!i}>${p.editorNone}</option>
                ${i?this._options(o,i):this._options(o,void 0,!1)}
              </select>
            </label>`}`}_style(){return c`<style>
      :host { display: block; }
      label { display: block; margin-bottom: 12px; color: var(--primary-text-color); }
      select, input { display: block; width: 100%; box-sizing: border-box; margin-top: 4px; padding: 8px; }
      .err { color: var(--secondary-text-color); margin-top: 8px; }
    </style>`}};A([L()],I.prototype,"_config",2),A([L()],I.prototype,"_items",2),A([L()],I.prototype,"_error",2),A([L()],I.prototype,"_loaded",2);customElements.get("transit-commute-card-editor")||customElements.define("transit-commute-card-editor",I);var f={navy:"#1b2a4a",orange:"#e8731b",teal:"#0f8b8d",red:"#d7263d",grey:"#8a94a6",green:"#2fa84f",ink:"var(--tc-ink, #1b2a4a)"},$e=Et`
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
    background: ${V(f.green)};
    margin-left: 6px;
  }
  .scheduled {
    color: ${V(f.grey)};
    font-size: 12px;
    margin-left: 6px;
  }
  .disruption {
    margin-top: 8px;
    color: ${V(f.orange)};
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
`;var on={on_time:{label:"On time",color:f.teal},cancelled:{label:"Cancelled",color:f.red},disrupted:{label:"Disrupted",color:f.orange},scheduled_only:{label:"Scheduled",color:f.grey},no_service:{label:"No service",color:f.grey},inactive:{label:"Inactive",color:f.grey}};function be(n,t){return n==="late"?{label:`Late +${t??0} min`,color:f.red}:on[n]??{label:String(n??""),color:f.grey}}function vt(n){return!n||!Object.prototype.hasOwnProperty.call(Bt,n)?null:Bt[n]}var ve={train:"#e8731b",metro:"#0f8b8d",light_rail:"#b5233c",bus:"#1f6fb2",ferry:"#2b8a3e",coach:"#6b4fa0",school_bus:"#6b4fa0",on_demand:"#6b4fa0",other:"#5f6b7a",walk:"#5f6b7a"};function bt(n){return n&&ve[n]||ve.other}function xe(n){let t=n?.trim().split(/\s+/)[0];return t||null}var xt=n=>n instanceof Date?n:new Date(n);function B(n,t){let e=xt(n).getTime()-t.getTime();return Number.isFinite(e)?Math.max(0,Math.floor(e/6e4)):0}function zt(n,t){let e=t.getTime()-xt(n).getTime();return Number.isFinite(e)?Math.max(0,Math.floor(e/1e3)):0}function Ae(n,t){return Math.floor(zt(n,t)/60)}function Se(n){return n.locale?.time_zone==="server"?n.config?.time_zone:void 0}function w(n,t){let e={hour:"2-digit",minute:"2-digit"};t.locale?.time_format==="12"?e.hour12=!0:t.locale?.time_format==="24"&&(e.hour12=!1);let r=Se(t);return r&&(e.timeZone=r),new Intl.DateTimeFormat(t.locale?.language,e).format(xt(n))}function Jt(n,t){return new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",...t?{timeZone:t}:{}}).format(n)}function an(n){let[t,e,r]=n.split("-").map(Number);return new Date(Date.UTC(t,e-1,r+1)).toISOString().slice(0,10)}function we(n,t,e){let r=xt(n),s=Se(e),i=w(r,e),o=Jt(r,s);return o===Jt(t,s)?`today ${i}`:o===an(Jt(t,s))?`tomorrow ${i}`:`${new Intl.DateTimeFormat(e.locale?.language,{weekday:"short",...s?{timeZone:s}:{}}).format(r)} ${i}`}function K(n){return n?c`<span class="live-dot" aria-label=${p.live}></span>`:c`<span class="scheduled">${p.scheduled}</span>`}function at(n){let t=be(n.status,n.delay_minutes);return c`<div class="header">
    <span class="title">${n.name}</span>
    <span class="chip" style="background:${t.color}">${t.label}</span>
  </div>`}function Z(n){return(n?.legs??[]).some(t=>t&&t.mode!=="walk"&&t.is_cancelled===!0)}function ke(n){return(n?.legs??[]).find(e=>e&&e.mode!=="walk")?.is_realtime===!0}function lt(n,t,e=!1){let r=xe(t);return r?c`<span class="badge ${e?"struck":""}" style="background:${bt(n)}">${r}</span>`:d}function Ft(n){let t=(n??[]).filter(e=>e&&e.mode!=="walk").map(e=>lt(e.mode,e.line,!!e.is_cancelled));return c`${t}`}function qt(n,t,e){return Z(n)?c`<div class="option-row cancelled">
      ${Ft(n.legs)}
      ${n.departure?c`<span class="struck">dep ${w(n.departure,e)}</span>`:d}
      <span class="cancelled-label" style="color:${f.red}">${p.cancelled}</span>
    </div>`:c`<div class="option-row">
    ${Ft(n.legs)}
    ${n.departure?c`<span>dep ${w(n.departure,e)}</span>`:d}
    ${n.departure?c`<span>${B(n.departure,t)} min</span>`:d}
    ${K(ke(n))}
  </div>`}function Vt(n,t,e){return c`<div class="message">
    ${n.next_active?`${p.next} ${we(n.next_active,t,e)}`:p.noUpcoming}
  </div>`}function ln(n,t){if(!n.leave_by)return d;let e=B(n.leave_by,t),r=n.walk_source==="location"?c`<div class="sub">${p.fromLocation}</div>`:d,s=e<1?c`<span class="leave-num" style="color:${f.red}">${p.run}</span>`:c`${p.leaveIn} <span class="leave-num" style=${e<3?`color:${f.orange}`:""}>${e}</span> min`;return c`<div class="leave-main">${s}</div>${r}`}function cn(n,t){let e=Z(n);return c`<div class="option-main">
    ${Ft(n.legs)}
    <span class=${e?"struck":""}>
      dep ${n.departure?w(n.departure,t):"\u2014"} → arr
      ${n.arrival?w(n.arrival,t):"\u2014"}
    </span>
    ${e?c`<span class="cancelled-label" style="color:${f.red}">${p.cancelled}</span>`:K(ke(n))}
  </div>`}function Yt(n){let t=(n.alerts??[]).find(r=>r?.counts);if(!t)return d;let e=n.impact_minutes!=null?c` +${n.impact_minutes} min`:d;return c`<div class="disruption">${t.title}${e}</div>`}function ct(n,t,e){return n.active===!1?Vt(n,t,e):c`<div class="message">${p.noServices}</div>`}function Ee(n,t,e){let r=at(n),s=(n.options??[]).filter(Boolean);return n.active===!1||s.length===0?c`${r}${ct(n,t,e)}`:c`${r}${Z(s[0])?d:ln(n,t)}${cn(s[0],e)}
    ${s.slice(1,3).map(i=>qt(i,t,e))}
    ${Yt(n)}`}function un(n){let t=n?.trim();return t?/^[A-Za-z]{2,}\b/.test(t)?t:`Platform ${t}`:null}function pn(n,t){let e=n.is_cancelled===!0,r=un(n.platform),s=vt(n.occupancy),i=n.estimated??n.planned,o=i?B(i,t):null;return c`<div class="board-row">
    ${lt(n.mode,n.line,e)}
    <span class="headsign ${e?"struck":""}">${n.headsign??""}</span>
    ${r?c`<span class="platform">${r}</span>`:d}
    ${e?c`<span class="cancelled-label" style="color:${f.red}">${p.cancelled}</span>`:c`${o!=null?c`<span class="minutes">${o===0?"Now":`${o} min`}</span>`:d}
        ${K(!!n.is_realtime)}
        ${s?c`<span class="occupancy">${s}</span>`:d}`}
  </div>`}function dn(n){let t=Number(n);return Number.isFinite(t)&&t>=1?Math.min(20,Math.floor(t)):8}function Le(n,t,e,r){let s=c`<div class="header"><span class="title">${n.stop?.name||n.name}</span></div>`,i=(n.departures??[]).filter(Boolean).slice(0,dn(r));return i.length===0?c`${s}<div class="message">${p.noDepartures}</div>`:c`${s}${i.map(o=>pn(o,t))}`}var Ce=n=>{if(!n)return null;let t=new Date(n).getTime();return Number.isNaN(t)?null:t},Re=n=>Ce(n.departure_estimated??n.departure_planned),hn=n=>Ce(n.arrival_estimated??n.arrival_planned);function mn(n,t){let e=(n?.legs??[]).filter(Boolean),r=[];return e.forEach((s,i)=>{let o=Re(s),a=hn(s),l=o!=null&&a!=null?Math.max(0,(a-o)/6e4):0;r.push({kind:"leg",mode:s.mode,line:s.line??null,minutes:l,risky:!1});let u=e[i+1];if(!u)return;let h=Re(u);if(a==null||h==null)return;let m=(h-a)/6e4;m<=0||r.push({kind:"gap",mode:"",line:null,minutes:m,risky:s.mode!=="walk"&&u.mode!=="walk"&&m<t})}),r}function fn(n,t){let e=`flex-grow:${t};flex-basis:0;`;return n.kind==="gap"?e+(n.risky?`background:${f.red};`:"background:transparent;"):n.mode==="walk"?e+`background:${f.grey};border:1px dashed ${f.ink};`:e+`background:${bt(n.mode)};`}function gn(n,t){let e=mn(n,t),r=e.reduce((s,i)=>s+i.minutes,0);return c`<div class="strip">
    ${e.map(s=>{let i=r>0?s.minutes:1,o=s.kind==="gap"?`seg gap${s.risky?" risky":""}`:`seg${s.mode==="walk"?" walk":""}`;return c`<div class=${o} style=${fn(s,i)}></div>`})}
  </div>`}function yn(n,t){let e=n.departure_estimated??n.departure_planned,r=n.arrival_estimated??n.arrival_planned,s=o=>o?w(o,t):"\u2014",i=vt(n.occupancy);return c`<div class="leg-row">
    ${lt(n.mode,n.line,!!n.is_cancelled)}
    <span class=${n.is_cancelled?"struck":""}>
      ${n.origin?.name??""} ${s(e)} → ${n.destination?.name??""} ${s(r)}
    </span>
    ${n.is_cancelled?c`<span class="cancelled-label" style="color:${f.red}">${p.cancelled}</span>`:c`${K(!!n.is_realtime)}${i?c`<span class="occupancy">${i}</span>`:d}`}
  </div>`}function Wt(n,t,e){let r=at(n),s=(n.options??[]).filter(Boolean);if(n.active===!1||s.length===0)return c`${r}${ct(n,t,e)}`;let i=s[0],o=(i.legs??[]).filter(a=>a&&a.mode!=="walk");return c`${r}${gn(i,n.min_transfer_minutes??0)}
    ${o.map(a=>yn(a,e))}
    ${s.slice(1,3).map(a=>qt(a,t,e))}
    ${Yt(n)}`}var Xt=Math.PI/180,At=n=>Array.isArray(n)&&Number.isFinite(n[0])&&Number.isFinite(n[1]);function Me(n,t,e,r){let s=(n??[]).filter(At),i=t/2,o=e/2;if(s.length===0)return()=>[i,o];let a=s.reduce((x,R)=>x+R[0],0)/s.length,l=Math.cos(a*Xt),u=x=>x*l,h=x=>-x,m=1/0,g=-1/0,_=1/0,b=-1/0;for(let[x,R]of s)m=Math.min(m,u(R)),g=Math.max(g,u(R)),_=Math.min(_,h(x)),b=Math.max(b,h(x));let k=g-m,N=b-_,T=Math.max(0,t-2*r),pt=Math.max(0,e-2*r),J=[];if(k>0&&J.push(T/k),N>0&&J.push(pt/N),J.length===0)return()=>[i,o];let D=Math.min(...J),z=r+(T-k*D)/2,wt=r+(pt-N*D)/2;return(x,R)=>!Number.isFinite(x)||!Number.isFinite(R)?[i,o]:[z+(u(R)-m)*D,wt+(h(x)-_)*D]}function Te(n,t,e,r,s){let i=(n??[]).filter(At);if(i.length<2)return r;let o=Math.cos(i.reduce((g,_)=>g+_[0],0)/i.length*Xt),a=i.map(g=>g[0]),l=i.map(g=>g[1]*o),u=Math.max(...l)-Math.min(...l),h=Math.max(...a)-Math.min(...a);if(u<=0)return s;let m=Math.round((t-2*e)*h/u+2*e);return Math.min(s,Math.max(r,m))}function Gt(n,t){let e=n??[];if(!At(t))return 0;let r=Math.cos(t[0]*Xt),s=0,i=1/0;return e.forEach((o,a)=>{if(!At(o))return;let l=o[0]-t[0],u=(o[1]-t[1])*r,h=u*u+l*l;h<i&&(i=h,s=a)}),s}function De(n,t,e){let r=Math.max(0,(n?.length??0)-1),s=a=>Math.min(r,Math.max(0,Math.round(a))),i=s(Number.isFinite(e)?e:0);if(t==null||!Number.isFinite(t))return{travelled:null,approach:null,rest:[0,r]};let o=s(t);return o<i?{travelled:[0,o],approach:[o,i],rest:[i,r]}:{travelled:[0,o],approach:null,rest:[Math.max(o,i),r]}}var ut=320,_n=160,$n=320,Oe=12,vn="5 4",bn=60,xn=180,$=n=>typeof n=="number"&&Number.isFinite(n);function An(n,t,e){let r=n.tracking;if(r?.boarded)return{text:r.arrival?`${p.onBoard} \xB7 ${p.arrive} ${w(r.arrival,e)}`:p.onBoard,cancelled:!1};let s=(n.options??[]).filter(Boolean),i;if(r)i=r.departure??s.find(a=>a.departure)?.departure??null;else{let a=s.filter(l=>l.departure);if(Z(s[0]))return{text:p.cancelled,cancelled:!0};if(i=a.find(l=>!Z(l))?.departure??null,!i&&a.length>0)return{text:p.cancelled,cancelled:!0}}if(!i)return null;let o=r&&$(r.stops_away)?` \xB7 ${r.stops_away} ${p.stopsAway}`:"";return{text:`${B(i,t)} min${o}`,cancelled:!1}}function Sn(n,t,e,r){let s=An(n,t,e);if(!s)return c`${ct(n,t,e)}${Ne(r)}`;let i=s.cancelled?c`<div class="answer leave-main" style="color:${f.red}">${s.text}</div>`:c`<div class="answer leave-main">${s.text}</div>`;return c`<div class="answer-row">${i}${r}</div>`}var Ne=n=>n===d?d:c`<div class="view-toggle-row">${n}</div>`,Kt=n=>c`<div class="message map-note">${n}</div>`;function Zt(n,t,e,r,s,i,o){if(!t)return d;let a=n.slice(t[0],t[1]+1);return a.length<2?d:S`<polyline class=${e} points=${a.map(l=>l.join(",")).join(" ")}
    fill="none" stroke=${r} stroke-width=${s} stroke-linecap="round"
    stroke-linejoin="round" stroke-dasharray=${i?vn:d}
    opacity=${o??d}></polyline>`}function wn(n,t,e){if(!n.updated||!Number.isFinite(new Date(n.updated).getTime()))return{chip:d,stale:!1};let r=zt(n.updated,t);return r>=xn?{chip:c`<span class="gps-chip" style="color:${f.red}">${p.lastSeen} ${w(n.updated,e)}</span>`,stale:!0}:r>=bn?{chip:c`<span class="gps-chip" style="color:${f.grey}">${p.gps} ${Ae(n.updated,t)} ${p.minAgo}</span>`,stale:!1}:{chip:c`<span class="gps-chip" style="color:var(--primary-text-color)">${p.gps} ${r} ${p.secAgo}</span>`,stale:!1}}function kn([n,t],e,r){let s=$(e)?S`<polygon class="bus-arrow" points="${n},${t-11} ${n-3.5},${t-6} ${n+3.5},${t-6}"
        fill=${f.red} transform="rotate(${e} ${n} ${t})"></polygon>`:d,i=r?S`<circle class="bus hollow" cx=${n} cy=${t} r="5" fill="none" stroke=${f.red} stroke-width="2"></circle>`:S`<circle class="bus" cx=${n} cy=${t} r="5" fill=${f.red}></circle>`;return S`${s}${i}`}function En(n){return Math.min(ut-30,Math.max(30,n))}function Pe(n,t,e,r=d){let s=at(n);if(n.active===!1)return c`${s}${Ne(r)}${Vt(n,t,e)}`;let i=Sn(n,t,e,r);if(!(n.capabilities??[]).includes("vehicle_positions"))return c`${s}${i}${Kt(p.liveUnavailable)}`;let o=n.geometry,a=(Array.isArray(o?.points)?o.points:[]).filter(y=>Array.isArray(y)&&$(y[0])&&$(y[1]));if(!o||a.length<2)return c`${s}${i}${Kt(p.routeUnavailable)}`;let l=n.tracking??null,u=l?.vehicle&&$(l.vehicle.latitude)&&$(l.vehicle.longitude)?l.vehicle:null,h=(Array.isArray(l?.others)?l.others:[]).filter(y=>!!y&&$(y.latitude)&&$(y.longitude)),m=[...a,...u?[[u.latitude,u.longitude]]:[],...h.map(y=>[y.latitude,y.longitude])],g=Te(m,ut,Oe,_n,$n),_=Me(m,ut,g,Oe),b=a.map(([y,v])=>_(y,v)),k=(Array.isArray(o.stops)?o.stops:[]).filter(Boolean),N=$(o.origin_index)?o.origin_index:-1,T=k[N],pt=T&&$(T.latitude)&&$(T.longitude)?Gt(a,[T.latitude,T.longitude]):0,J=u?Gt(a,[u.latitude,u.longitude]):null,D=De(a,J,pt),z=!!o.approximate,wt=k.map((y,v)=>{if(!$(y.latitude)||!$(y.longitude))return d;let[F,q]=_(y.latitude,y.longitude);return v===N?S`<rect class="origin-stop" x=${F-3.5} y=${q-3.5} width="7" height="7" fill=${f.orange}></rect>`:v!==0&&v!==k.length-1?d:S`<circle class="stop" cx=${F} cy=${q} r="2.5" fill="var(--card-background-color, #fff)" stroke=${f.ink} stroke-width="1.2"></circle>`}),R=[...new Set([0,N,k.length-1])].filter(y=>y>=0&&y<k.length).map(y=>{let v=k[y];if(!$(v.latitude)||!$(v.longitude))return d;let[F,q]=_(v.latitude,v.longitude);return S`<text class="stop-label" x=${En(F)} y=${q>24?q-7:q+14}
      text-anchor="middle" font-size="9" fill="var(--secondary-text-color)" opacity="0.7">${v.name??""}</text>`}),je=h.map(y=>{let[v,F]=_(y.latitude,y.longitude);return S`<circle class="other-bus" cx=${v} cy=${F} r="3.5" fill=${f.grey}></circle>`}),Qt=u?wn(u,t,e):{chip:d,stale:!1},Ue=u?kn(_(u.latitude,u.longitude),u.bearing??null,Qt.stale):d,Ie=z?S`<text class="approx-label" x=${ut-4} y=${g-4} text-anchor="end" font-size="9"
        fill="var(--secondary-text-color)">${p.approximate}</text>`:d;return c`${s}${i}
    <svg class="route" viewBox="0 0 ${ut} ${g}" width="100%" role="img" aria-label=${n.name??""}>
      ${Zt(b,D.travelled,"travelled",f.ink,2,z,.3)}
      ${Zt(b,D.rest,"rest",f.ink,2,z)}
      ${Zt(b,D.approach,"approach",f.orange,4,z)}
      ${wt}${R}${je}${Ue}${Ie}
    </svg>
    ${u?Qt.chip:Kt(p.liveFrom)}`}function He(n){let t=n.find(s=>s.active);if(t)return t;let e=s=>{let i=s.next_active?Date.parse(s.next_active):NaN;return Number.isNaN(i)?1/0:i},r=null;for(let s of n)(r===null||e(s)<e(r))&&(r=s);return r}var St=class{constructor(t,e,r,s){this._fetch=t;this._intervalMs=e;this._onData=r;this._onError=s;this._inFlight=!1;this._running=!1;this._visible=()=>document.visibilityState==="visible";this._onVisibility=()=>{!this._running||!this._visible()||(this._timer!==void 0&&clearInterval(this._timer),this._timerStart(),this._tick())}}start(){this._running||(this._running=!0,document.addEventListener("visibilitychange",this._onVisibility),this._timerStart(),this._visible()&&this._tick())}stop(){this._running=!1,document.removeEventListener("visibilitychange",this._onVisibility),this._timer!==void 0&&clearInterval(this._timer),this._timer=void 0}_timerStart(){this._timer=setInterval(()=>{this._visible()&&this._tick()},this._intervalMs)}async _tick(){if(!this._inFlight){this._inFlight=!0;try{let t=await this._fetch();this._running&&this._onData(t)}catch(t){this._running&&this._onError(t)}finally{this._inFlight=!1}}}};var Ln=2e4,Rn=3e4,Cn={leave_by:3,journey:4,board:4,map:6},M=class extends E{constructor(){super(...arguments);this._subs={};this._now=new Date;this._showJourney=!1;this._pollers=new Map;this._toggleMap=()=>{this._showJourney=!this._showJourney}}connectedCallback(){super.connectedCallback(),this._startPolling()}disconnectedCallback(){super.disconnectedCallback(),this._stopPolling()}updated(e){e.has("hass")&&this.toggleAttribute("dark",!!this.hass?.themes?.darkMode),e.has("hass")&&this.isConnected&&this._pollers.size===0&&this._startPolling()}_ids(){let e=this._config;return e?e.layout==="board"?e.board?[e.board]:[]:[...new Set(e.journeys??[])].slice(0,2):[]}_patch(e,r){let s=this._subs[e]??{error:!1,removed:!1};this._subs={...this._subs,[e]:{...s,...r}}}_startPolling(){if(!this.isConnected||!this.hass||!this._config)return;this._stopPolling();let e=this._config.layout==="board"?Rn:Ln;this._unsubscribeClock=_e(r=>{this._now=r});for(let r of this._ids()){let s=new St(()=>this.hass.callWS({type:"transit_commute/details",subentry_id:r}),e,i=>this._patch(r,{data:i,error:!1,removed:!1}),i=>{i?.code==="not_found"?(this._patch(r,{removed:!0,error:!1}),s.stop()):this._patch(r,{error:!0})});this._pollers.set(r,s),s.start()}}_stopPolling(){for(let e of this._pollers.values())e.stop();this._pollers.clear(),this._unsubscribeClock?.(),this._unsubscribeClock=void 0}setConfig(e){let r=e?.layout??"leave_by";if(r==="board"){if(!e.board)throw new Error(p.chooseBoard)}else if(!e?.journeys||e.journeys.length===0)throw new Error(p.chooseJourney);this._config={...e,layout:r},this._subs={},this._showJourney=!1,this.isConnected&&this._startPolling()}getCardSize(){return Cn[this._config?.layout??"leave_by"]??3}static async getStubConfig(e){let r=[];try{r=(await e.callWS({type:"transit_commute/list"}))?.items??[]}catch{r=[]}let s=r.find(a=>a.type==="journey");if(!s){let a=r.find(l=>l.type==="board");return a?{layout:"board",board:a.subentry_id}:{layout:"leave_by",journeys:[]}}let i=[s.subentry_id],o=s.pair_id?r.find(a=>a.type==="journey"&&a.pair_id===s.pair_id&&a!==s):void 0;return o&&i.push(o.subentry_id),{layout:"leave_by",journeys:i}}static getConfigElement(){return document.createElement("transit-commute-card-editor")}_toggleButton(e){return c`<button
      type="button"
      class="view-toggle"
      @click=${r=>{r.stopPropagation(),this._toggleMap()}}
    >${e}</button>`}_tappable(e,r,s){return c`<div class="view-toggle-row">
        <button type="button" class="view-toggle" @click=${this._toggleMap}>${r}</button>
      </div>
      <div class=${e} @click=${this._toggleMap}>${s}</div>`}_renderJourney(e,r,s){switch(this._config?.layout){case"journey":return Wt(e,r,s);case"map":return this._showJourney?this._tappable("journey-tap",p.showMap,Wt(e,r,s)):c`<div class="map-tap compact" @click=${this._toggleMap}>
              ${Pe(e,r,s,this._toggleButton(p.showJourney))}
            </div>`;default:return Ee(e,r,s)}}_renderBoard(e,r,s){return Le(e,r,s,this._config?.max_departures??8)}_body(){let e=this._config,r=this._ids(),s=r.map(h=>this._subs[h]).filter(h=>!!h),i=s.filter(h=>!h.removed);if(r.length>0&&s.length===r.length&&i.length===0)return c`<div class="message">${p.removed}</div>`;let o=i.some(h=>h.error),a=o?c`<span class="chip" style="background:${f.grey}">${p.connectionLost}</span>`:d,l=this.hass,u;try{if(l)if(e.layout==="board"){let h=i[0]?.data;h&&h.type==="board"&&(u=this._renderBoard(h,this._now,l))}else{let h=i.map(g=>g.data).filter(g=>!!g&&g.type==="journey"),m=He(h);m&&(u=this._renderJourney(m,this._now,l))}}catch{u=void 0}if(!u){let h=o?p.unreachable:p.loading;return c`<div class="title">${p.title}</div><div class="message">${h}</div>`}return c`${a}${u}`}render(){return this._config?c`<ha-card>${this._body()}</ha-card>`:d}};M.styles=$e,A([yt({attribute:!1})],M.prototype,"hass",2),A([L()],M.prototype,"_config",2),A([L()],M.prototype,"_subs",2),A([L()],M.prototype,"_now",2),A([L()],M.prototype,"_showJourney",2);customElements.get("transit-commute-card")||customElements.define("transit-commute-card",M);window.customCards=window.customCards||[];window.customCards.some(n=>n.type==="transit-commute-card")||window.customCards.push({type:"transit-commute-card",name:"Transit Commute",description:"Leave-by, journey, departure board and live map",preview:!0});export{M as TransitCommuteCard};
