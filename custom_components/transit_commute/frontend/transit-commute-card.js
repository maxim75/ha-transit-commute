var Ee=Object.defineProperty;var ke=Object.getOwnPropertyDescriptor;var A=(r,t,e,s)=>{for(var n=s>1?void 0:s?ke(t,e):t,i=r.length-1,o;i>=0;i--)(o=r[i])&&(n=(s?o(t,e,n):o(n))||n);return s&&n&&Ee(t,e,n),n};var at=globalThis,lt=at.ShadowRoot&&(at.ShadyCSS===void 0||at.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,$t=Symbol(),Vt=new WeakMap,G=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==$t)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(lt&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=Vt.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&Vt.set(e,t))}return t}toString(){return this.cssText}},F=r=>new G(typeof r=="string"?r:r+"",void 0,$t),vt=(r,...t)=>{let e=r.length===1?r[0]:t.reduce((s,n,i)=>s+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(n)+r[i+1],r[0]);return new G(e,r,$t)},qt=(r,t)=>{if(lt)r.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),n=at.litNonce;n!==void 0&&s.setAttribute("nonce",n),s.textContent=e.cssText,r.appendChild(s)}},bt=lt?r=>r:r=>r instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return F(e)})(r):r;var{is:Le,defineProperty:Re,getOwnPropertyDescriptor:Ce,getOwnPropertyNames:Te,getOwnPropertySymbols:De,getPrototypeOf:Me}=Object,ct=globalThis,Wt=ct.trustedTypes,Oe=Wt?Wt.emptyScript:"",Ne=ct.reactiveElementPolyfillSupport,X=(r,t)=>r,K={toAttribute(r,t){switch(t){case Boolean:r=r?Oe:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,t){let e=r;switch(t){case Boolean:e=r!==null;break;case Number:e=r===null?null:Number(r);break;case Object:case Array:try{e=JSON.parse(r)}catch{e=null}}return e}},ut=(r,t)=>!Le(r,t),Yt={attribute:!0,type:String,converter:K,reflect:!1,useDefault:!1,hasChanged:ut};Symbol.metadata??=Symbol("metadata"),ct.litPropertyMetadata??=new WeakMap;var T=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=Yt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),n=this.getPropertyDescriptor(t,s,e);n!==void 0&&Re(this.prototype,t,n)}}static getPropertyDescriptor(t,e,s){let{get:n,set:i}=Ce(this.prototype,t)??{get(){return this[e]},set(o){this[e]=o}};return{get:n,set(o){let a=n?.call(this);i?.call(this,o),this.requestUpdate(t,a,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??Yt}static _$Ei(){if(this.hasOwnProperty(X("elementProperties")))return;let t=Me(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(X("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(X("properties"))){let e=this.properties,s=[...Te(e),...De(e)];for(let n of s)this.createProperty(n,e[n])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,n]of e)this.elementProperties.set(s,n)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let n=this._$Eu(e,s);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let n of s)e.unshift(bt(n))}else t!==void 0&&e.push(bt(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return qt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),n=this.constructor._$Eu(t,s);if(n!==void 0&&s.reflect===!0){let i=(s.converter?.toAttribute!==void 0?s.converter:K).toAttribute(e,s.type);this._$Em=t,i==null?this.removeAttribute(n):this.setAttribute(n,i),this._$Em=null}}_$AK(t,e){let s=this.constructor,n=s._$Eh.get(t);if(n!==void 0&&this._$Em!==n){let i=s.getPropertyOptions(n),o=typeof i.converter=="function"?{fromAttribute:i.converter}:i.converter?.fromAttribute!==void 0?i.converter:K;this._$Em=n;let a=o.fromAttribute(e,i.type);this[n]=a??this._$Ej?.get(n)??a,this._$Em=null}}requestUpdate(t,e,s,n=!1,i){if(t!==void 0){let o=this.constructor;if(n===!1&&(i=this[t]),s??=o.getPropertyOptions(t),!((s.hasChanged??ut)(i,e)||s.useDefault&&s.reflect&&i===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:n,wrapped:i},o){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??e??this[t]),i!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),n===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[n,i]of this._$Ep)this[n]=i;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[n,i]of s){let{wrapped:o}=i,a=this[n];o!==!0||this._$AL.has(n)||a===void 0||this.C(n,void 0,i,a)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};T.elementStyles=[],T.shadowRootOptions={mode:"open"},T[X("elementProperties")]=new Map,T[X("finalized")]=new Map,Ne?.({ReactiveElement:T}),(ct.reactiveElementVersions??=[]).push("2.1.2");var Lt=globalThis,Gt=r=>r,pt=Lt.trustedTypes,Xt=pt?pt.createPolicy("lit-html",{createHTML:r=>r}):void 0,re="$lit$",M=`lit$${Math.random().toFixed(9).slice(2)}$`,se="?"+M,Pe=`<${se}>`,P=document,Q=()=>P.createComment(""),tt=r=>r===null||typeof r!="object"&&typeof r!="function",Rt=Array.isArray,He=r=>Rt(r)||typeof r?.[Symbol.iterator]=="function",xt=`[ 	
\f\r]`,Z=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Kt=/-->/g,Zt=/>/g,O=RegExp(`>|${xt}(?:([^\\s"'>=/]+)(${xt}*=${xt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Qt=/'/g,te=/"/g,ne=/^(?:script|style|textarea|title)$/i,Ct=r=>(t,...e)=>({_$litType$:r,strings:t,values:e}),c=Ct(1),S=Ct(2),br=Ct(3),H=Symbol.for("lit-noChange"),p=Symbol.for("lit-nothing"),ee=new WeakMap,N=P.createTreeWalker(P,129);function ie(r,t){if(!Rt(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return Xt!==void 0?Xt.createHTML(t):t}var je=(r,t)=>{let e=r.length-1,s=[],n,i=t===2?"<svg>":t===3?"<math>":"",o=Z;for(let a=0;a<e;a++){let l=r[a],h,d,m=-1,y=0;for(;y<l.length&&(o.lastIndex=y,d=o.exec(l),d!==null);)y=o.lastIndex,o===Z?d[1]==="!--"?o=Kt:d[1]!==void 0?o=Zt:d[2]!==void 0?(ne.test(d[2])&&(n=RegExp("</"+d[2],"g")),o=O):d[3]!==void 0&&(o=O):o===O?d[0]===">"?(o=n??Z,m=-1):d[1]===void 0?m=-2:(m=o.lastIndex-d[2].length,h=d[1],o=d[3]===void 0?O:d[3]==='"'?te:Qt):o===te||o===Qt?o=O:o===Kt||o===Zt?o=Z:(o=O,n=void 0);let _=o===O&&r[a+1].startsWith("/>")?" ":"";i+=o===Z?l+Pe:m>=0?(s.push(h),l.slice(0,m)+re+l.slice(m)+M+_):l+M+(m===-2?a:_)}return[ie(r,i+(r[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},et=class r{constructor({strings:t,_$litType$:e},s){let n;this.parts=[];let i=0,o=0,a=t.length-1,l=this.parts,[h,d]=je(t,e);if(this.el=r.createElement(h,s),N.currentNode=this.el.content,e===2||e===3){let m=this.el.content.firstChild;m.replaceWith(...m.childNodes)}for(;(n=N.nextNode())!==null&&l.length<a;){if(n.nodeType===1){if(n.hasAttributes())for(let m of n.getAttributeNames())if(m.endsWith(re)){let y=d[o++],_=n.getAttribute(m).split(M),b=/([.?@])?(.*)/.exec(y);l.push({type:1,index:i,name:b[2],strings:_,ctor:b[1]==="."?St:b[1]==="?"?wt:b[1]==="@"?Et:q}),n.removeAttribute(m)}else m.startsWith(M)&&(l.push({type:6,index:i}),n.removeAttribute(m));if(ne.test(n.tagName)){let m=n.textContent.split(M),y=m.length-1;if(y>0){n.textContent=pt?pt.emptyScript:"";for(let _=0;_<y;_++)n.append(m[_],Q()),N.nextNode(),l.push({type:2,index:++i});n.append(m[y],Q())}}}else if(n.nodeType===8)if(n.data===se)l.push({type:2,index:i});else{let m=-1;for(;(m=n.data.indexOf(M,m+1))!==-1;)l.push({type:7,index:i}),m+=M.length-1}i++}}static createElement(t,e){let s=P.createElement("template");return s.innerHTML=t,s}};function V(r,t,e=r,s){if(t===H)return t;let n=s!==void 0?e._$Co?.[s]:e._$Cl,i=tt(t)?void 0:t._$litDirective$;return n?.constructor!==i&&(n?._$AO?.(!1),i===void 0?n=void 0:(n=new i(r),n._$AT(r,e,s)),s!==void 0?(e._$Co??=[])[s]=n:e._$Cl=n),n!==void 0&&(t=V(r,n._$AS(r,t.values),n,s)),t}var At=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,n=(t?.creationScope??P).importNode(e,!0);N.currentNode=n;let i=N.nextNode(),o=0,a=0,l=s[0];for(;l!==void 0;){if(o===l.index){let h;l.type===2?h=new rt(i,i.nextSibling,this,t):l.type===1?h=new l.ctor(i,l.name,l.strings,this,t):l.type===6&&(h=new kt(i,this,t)),this._$AV.push(h),l=s[++a]}o!==l?.index&&(i=N.nextNode(),o++)}return N.currentNode=P,n}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},rt=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,n){this.type=2,this._$AH=p,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=n,this._$Cv=n?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=V(this,t,e),tt(t)?t===p||t==null||t===""?(this._$AH!==p&&this._$AR(),this._$AH=p):t!==this._$AH&&t!==H&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):He(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==p&&tt(this._$AH)?this._$AA.nextSibling.data=t:this.T(P.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,n=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=et.createElement(ie(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===n)this._$AH.p(e);else{let i=new At(n,this),o=i.u(this.options);i.p(e),this.T(o),this._$AH=i}}_$AC(t){let e=ee.get(t.strings);return e===void 0&&ee.set(t.strings,e=new et(t)),e}k(t){Rt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,n=0;for(let i of t)n===e.length?e.push(s=new r(this.O(Q()),this.O(Q()),this,this.options)):s=e[n],s._$AI(i),n++;n<e.length&&(this._$AR(s&&s._$AB.nextSibling,n),e.length=n)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=Gt(t).nextSibling;Gt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},q=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,n,i){this.type=1,this._$AH=p,this._$AN=void 0,this.element=t,this.name=e,this._$AM=n,this.options=i,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=p}_$AI(t,e=this,s,n){let i=this.strings,o=!1;if(i===void 0)t=V(this,t,e,0),o=!tt(t)||t!==this._$AH&&t!==H,o&&(this._$AH=t);else{let a=t,l,h;for(t=i[0],l=0;l<i.length-1;l++)h=V(this,a[s+l],e,l),h===H&&(h=this._$AH[l]),o||=!tt(h)||h!==this._$AH[l],h===p?t=p:t!==p&&(t+=(h??"")+i[l+1]),this._$AH[l]=h}o&&!n&&this.j(t)}j(t){t===p?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},St=class extends q{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===p?void 0:t}},wt=class extends q{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==p)}},Et=class extends q{constructor(t,e,s,n,i){super(t,e,s,n,i),this.type=5}_$AI(t,e=this){if((t=V(this,t,e,0)??p)===H)return;let s=this._$AH,n=t===p&&s!==p||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,i=t!==p&&(s===p||n);n&&this.element.removeEventListener(this.name,this,s),i&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},kt=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){V(this,t)}};var Ue=Lt.litHtmlPolyfillSupport;Ue?.(et,rt),(Lt.litHtmlVersions??=[]).push("3.3.3");var oe=(r,t,e)=>{let s=e?.renderBefore??t,n=s._$litPart$;if(n===void 0){let i=e?.renderBefore??null;s._$litPart$=n=new rt(t.insertBefore(Q(),i),i,void 0,e??{})}return n._$AI(r),n};var Tt=globalThis,k=class extends T{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=oe(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return H}};k._$litElement$=!0,k.finalized=!0,Tt.litElementHydrateSupport?.({LitElement:k});var Ie=Tt.litElementPolyfillSupport;Ie?.({LitElement:k});(Tt.litElementVersions??=[]).push("4.2.2");var Be={attribute:!0,type:String,converter:K,reflect:!1,hasChanged:ut},Je=(r=Be,t,e)=>{let{kind:s,metadata:n}=e,i=globalThis.litPropertyMetadata.get(n);if(i===void 0&&globalThis.litPropertyMetadata.set(n,i=new Map),s==="setter"&&((r=Object.create(r)).wrapped=!0),i.set(e.name,r),s==="accessor"){let{name:o}=e;return{set(a){let l=t.get.call(this);t.set.call(this,a),this.requestUpdate(o,l,r,!0,a)},init(a){return a!==void 0&&this.C(o,void 0,r,a),a}}}if(s==="setter"){let{name:o}=e;return function(a){let l=this[o];t.call(this,a),this.requestUpdate(o,l,r,!0,a)}}throw Error("Unsupported decorator location: "+s)};function dt(r){return(t,e)=>typeof e=="object"?Je(r,t,e):((s,n,i)=>{let o=n.hasOwnProperty(i);return n.constructor.createProperty(i,s),o?Object.getOwnPropertyDescriptor(n,i):void 0})(r,t,e)}function L(r){return dt({...r,state:!0,attribute:!1})}var u={title:"Transit Commute",loading:"Loading\u2026",attribution:"Data: Transport for NSW, CC BY 4.0",chooseJourney:"Choose a journey",chooseBoard:"Choose a stop board",removed:"This journey or stop board was removed. Edit the card to choose another.",unreachable:"Can't reach Transit Commute",connectionLost:"Connection lost",scheduled:"scheduled",cancelled:"Cancelled",leaveIn:"Leave in",run:"Run",fromLocation:"from your location",next:"Next:",noUpcoming:"No upcoming window",noServices:"No services found",live:"live",noDepartures:"No departures in the next hour",liveUnavailable:"Live position unavailable",routeUnavailable:"Route not available yet",liveFrom:"Live position shows from 30 min before departure",approximate:"approximate",onBoard:"On board",arrive:"arrive",stopsAway:"stops away",gps:"GPS",secAgo:"s ago",minAgo:"min ago",lastSeen:"last seen",showJourney:"Show journey details",showMap:"Show live map",editorEmpty:"Add a journey or stop board in Settings \u2192 Devices & services \u2192 Transit Commute first.",editorLayout:"Layout",editorJourney:"Journey",editorReturn:"Return trip",editorSelect:"Select\u2026",editorNone:"None",editorBoard:"Stop board",editorMax:"Max departures",layoutLeaveBy:"Leave by",layoutJourney:"Journey",layoutBoard:"Departure board",layoutMap:"Live map"},Dt={MANY_SEATS:"Many seats",FEW_SEATS:"Few seats",STANDING_ONLY:"Standing only",FULL:"Full"};var ze=[["leave_by",u.layoutLeaveBy],["journey",u.layoutJourney],["board",u.layoutBoard],["map",u.layoutMap]],j=class extends k{constructor(){super(...arguments);this._config={layout:"leave_by"};this._items=[];this._loaded=!1;this._fetched=!1}set hass(e){this._hass=e,!this._fetched&&(this._fetched=!0,e.callWS({type:"transit_commute/list"}).then(s=>{this._items=s?.items??[],this._loaded=!0}).catch(s=>{this._error=String(s?.message??s??""),this._loaded=!0}))}get hass(){return this._hass}setConfig(e){this._config={...e,layout:e?.layout??"leave_by"}}_journeys(){return this._items.filter(e=>e.type==="journey")}_partner(e){let s=this._items.find(n=>n.subentry_id===e);if(s?.pair_id)return this._journeys().find(n=>n.pair_id===s.pair_id&&n.subentry_id!==e)?.subentry_id}_emit(e){this._config=e,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:e},bubbles:!0,composed:!0}))}_onLayout(e){let s=e.target.value,{journeys:n,board:i,max_departures:o,...a}=this._config;if(s==="board"){let l=this._items.find(h=>h.type==="board")?.subentry_id;this._emit({...a,layout:s,board:i??l,max_departures:o??8})}else{let l=this._journeys()[0]?.subentry_id,h=n?.length?n:l?[l,this._partner(l)]:[];this._emit({...a,layout:s,journeys:h.filter(d=>!!d)})}}_onJourney(e){let s=e.target.value,n=this._partner(s);this._emit({...this._config,journeys:n?[s,n]:[s]})}_onReturn(e){let s=e.target.value,n=this._config.journeys?.[0];n&&this._emit({...this._config,journeys:s?[n,s]:[n]})}_onBoard(e){this._emit({...this._config,board:e.target.value})}_onMax(e){let s=Math.round(Number(e.target.value));Number.isFinite(s)&&this._emit({...this._config,max_departures:Math.min(20,Math.max(1,s))})}_options(e,s,n=!0){let i=e.some(a=>a.subentry_id===s);return[...n&&!i?[c`<option value="" disabled selected>${u.editorSelect}</option>`]:[],...e.map(a=>c`<option value=${a.subentry_id} ?selected=${a.subentry_id===s}>
        ${a.title}
      </option>`)]}render(){let e=this._config;if(!this._loaded)return c`<div class="empty">${u.loading}</div>`;if(this._error!==void 0||this._items.length===0)return c`<div class="empty">${u.editorEmpty}</div>
        ${this._error?c`<div class="err">${this._error}</div>`:p}${this._style()}`;let s=this._journeys(),n=e.journeys?.[0]??s[0]?.subentry_id,i=e.journeys?.[1],o=s.filter(l=>l.subentry_id!==n),a=e.layout==="board";return c`${this._style()}
      <label>${u.editorLayout}
        <select data-field="layout" @change=${this._onLayout}>
          ${ze.map(([l,h])=>c`<option value=${l} ?selected=${l===e.layout}>${h}</option>`)}
        </select>
      </label>
      ${a?c`<label>${u.editorBoard}
              <select data-field="board" @change=${this._onBoard}>
                ${this._options(this._items.filter(l=>l.type==="board"),e.board)}
              </select>
            </label>
            <label>${u.editorMax}
              <input
                data-field="max_departures"
                type="number"
                min="1"
                max="20"
                .value=${String(e.max_departures??8)}
                @change=${this._onMax}
              />
            </label>`:c`<label>${u.editorJourney}
              <select data-field="journey" @change=${this._onJourney}>
                ${this._options(s,n)}
              </select>
            </label>
            <label>${u.editorReturn}
              <select data-field="return" @change=${this._onReturn}>
                <option value="" ?selected=${!i}>${u.editorNone}</option>
                ${i?this._options(o,i):this._options(o,void 0,!1)}
              </select>
            </label>`}`}_style(){return c`<style>
      :host { display: block; }
      label { display: block; margin-bottom: 12px; color: var(--primary-text-color); }
      select, input { display: block; width: 100%; box-sizing: border-box; margin-top: 4px; padding: 8px; }
      .err { color: var(--secondary-text-color); margin-top: 8px; }
    </style>`}};A([L()],j.prototype,"_config",2),A([L()],j.prototype,"_items",2),A([L()],j.prototype,"_error",2),A([L()],j.prototype,"_loaded",2);customElements.get("transit-commute-card-editor")||customElements.define("transit-commute-card-editor",j);var f={navy:"#1b2a4a",orange:"#e8731b",teal:"#0f8b8d",red:"#d7263d",grey:"#8a94a6",green:"#2fa84f"},ae=vt`
  :host {
    display: block;
    color: var(--primary-text-color);
  }
  ha-card {
    background: var(--card-background-color);
    padding: 16px;
  }
  .attribution {
    color: var(--secondary-text-color);
    font-size: 11px;
    margin-top: 12px;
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
    background: ${F(f.green)};
    margin-left: 6px;
  }
  .scheduled {
    color: ${F(f.grey)};
    font-size: 12px;
    margin-left: 6px;
  }
  .disruption {
    margin-top: 8px;
    color: ${F(f.orange)};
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
  .gps-chip {
    display: inline-block;
    font-size: 12px;
    margin-top: 4px;
  }
  .struck {
    text-decoration: line-through;
  }
`;var Fe={on_time:{label:"On time",color:f.teal},cancelled:{label:"Cancelled",color:f.red},disrupted:{label:"Disrupted",color:f.orange},scheduled_only:{label:"Scheduled",color:f.grey},no_service:{label:"No service",color:f.grey},inactive:{label:"Inactive",color:f.grey}};function ce(r,t){return r==="late"?{label:`Late +${t??0} min`,color:f.red}:Fe[r]??{label:String(r??""),color:f.grey}}function mt(r){return!r||!Object.prototype.hasOwnProperty.call(Dt,r)?null:Dt[r]}var le={train:"#e8731b",metro:"#0f8b8d",light_rail:"#b5233c",bus:"#1f6fb2",ferry:"#2b8a3e",coach:"#6b4fa0",school_bus:"#6b4fa0",on_demand:"#6b4fa0",other:"#5f6b7a",walk:"#5f6b7a"};function ft(r){return r&&le[r]||le.other}function ue(r){let t=r?.trim().split(/\s+/)[0];return t||null}var gt=r=>r instanceof Date?r:new Date(r);function U(r,t){let e=gt(r).getTime()-t.getTime();return Number.isFinite(e)?Math.max(0,Math.floor(e/6e4)):0}function pe(r,t){let e=t.getTime()-gt(r).getTime();return Number.isFinite(e)?Math.max(0,Math.floor(e/1e3)):0}function de(r){return r.locale?.time_zone==="server"?r.config?.time_zone:void 0}function w(r,t){let e={hour:"2-digit",minute:"2-digit"};t.locale?.time_format==="12"?e.hour12=!0:t.locale?.time_format==="24"&&(e.hour12=!1);let s=de(t);return s&&(e.timeZone=s),new Intl.DateTimeFormat(t.locale?.language,e).format(gt(r))}function Mt(r,t){return new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",...t?{timeZone:t}:{}}).format(r)}function Ve(r){let[t,e,s]=r.split("-").map(Number);return new Date(Date.UTC(t,e-1,s+1)).toISOString().slice(0,10)}function he(r,t,e){let s=gt(r),n=de(e),i=w(s,e),o=Mt(s,n);return o===Mt(t,n)?`today ${i}`:o===Ve(Mt(t,n))?`tomorrow ${i}`:`${new Intl.DateTimeFormat(e.locale?.language,{weekday:"short",...n?{timeZone:n}:{}}).format(s)} ${i}`}function W(r){return r?c`<span class="live-dot" aria-label=${u.live}></span>`:c`<span class="scheduled">${u.scheduled}</span>`}function st(r){let t=ce(r.status,r.delay_minutes);return c`<div class="header">
    <span class="title">${r.name}</span>
    <span class="chip" style="background:${t.color}">${t.label}</span>
  </div>`}function Nt(r){return(r?.legs??[]).some(t=>t&&t.mode!=="walk"&&t.is_cancelled===!0)}function nt(r,t,e=!1){let s=ue(t);return s?c`<span class="badge ${e?"struck":""}" style="background:${ft(r)}">${s}</span>`:p}function Ot(r){let t=(r??[]).filter(e=>e&&e.mode!=="walk").map(e=>nt(e.mode,e.line,!!e.is_cancelled));return c`${t}`}function Pt(r,t,e){return Nt(r)?c`<div class="option-row cancelled">
      ${Ot(r.legs)}
      ${r.departure?c`<span class="struck">dep ${w(r.departure,e)}</span>`:p}
      <span class="cancelled-label" style="color:${f.red}">${u.cancelled}</span>
    </div>`:c`<div class="option-row">
    ${Ot(r.legs)}
    ${r.departure?c`<span>dep ${w(r.departure,e)}</span>`:p}
    ${r.departure?c`<span>${U(r.departure,t)} min</span>`:p}
    ${W(!!r.is_realtime)}
  </div>`}function Ht(r,t,e){return c`<div class="message">
    ${r.next_active?`${u.next} ${he(r.next_active,t,e)}`:u.noUpcoming}
  </div>`}function qe(r,t){if(!r.leave_by)return p;let e=U(r.leave_by,t),s=r.walk_source==="location"?c`<div class="sub">${u.fromLocation}</div>`:p,n=e<1?c`<span class="leave-num" style="color:${f.red}">${u.run}</span>`:c`${u.leaveIn} <span class="leave-num" style=${e<3?`color:${f.orange}`:""}>${e}</span> min`;return c`<div class="leave-main">${n}</div>${s}`}function We(r,t){let e=Nt(r);return c`<div class="option-main">
    ${Ot(r.legs)}
    <span class=${e?"struck":""}>
      dep ${r.departure?w(r.departure,t):"\u2014"} → arr
      ${r.arrival?w(r.arrival,t):"\u2014"}
    </span>
    ${e?c`<span class="cancelled-label" style="color:${f.red}">${u.cancelled}</span>`:W(!!r.is_realtime)}
  </div>`}function Ye(r){let t=(r.alerts??[]).find(s=>s?.counts);if(!t)return p;let e=r.impact_minutes!=null?c` +${r.impact_minutes} min`:p;return c`<div class="disruption">${t.title}${e}</div>`}function it(r,t,e){return r.active===!1?Ht(r,t,e):c`<div class="message">${u.noServices}</div>`}function me(r,t,e){let s=st(r),n=(r.options??[]).filter(Boolean);return r.active===!1||n.length===0?c`${s}${it(r,t,e)}`:c`${s}${Nt(n[0])?p:qe(r,t)}${We(n[0],e)}
    ${n.slice(1,3).map(i=>Pt(i,t,e))}
    ${Ye(r)}`}function Ge(r){let t=r?.trim();return t?/^[A-Za-z]{2,}\b/.test(t)?t:`Platform ${t}`:null}function Xe(r,t){let e=r.is_cancelled===!0,s=Ge(r.platform),n=mt(r.occupancy),i=r.estimated??r.planned,o=i?U(i,t):null;return c`<div class="board-row">
    ${nt(r.mode,r.line,e)}
    <span class="headsign ${e?"struck":""}">${r.headsign??""}</span>
    ${s?c`<span class="platform">${s}</span>`:p}
    ${e?c`<span class="cancelled-label" style="color:${f.red}">${u.cancelled}</span>`:c`${o!=null?c`<span class="minutes">${o===0?"Now":`${o} min`}</span>`:p}
        ${W(!!r.is_realtime)}
        ${n?c`<span class="occupancy">${n}</span>`:p}`}
  </div>`}function Ke(r){let t=Number(r);return Number.isFinite(t)&&t>=1?Math.min(20,Math.floor(t)):8}function fe(r,t,e,s){let n=c`<div class="header"><span class="title">${r.stop?.name||r.name}</span></div>`,i=(r.departures??[]).filter(Boolean).slice(0,Ke(s));return i.length===0?c`${n}<div class="message">${u.noDepartures}</div>`:c`${n}${i.map(o=>Xe(o,t))}`}var ye=r=>{if(!r)return null;let t=new Date(r).getTime();return Number.isNaN(t)?null:t},ge=r=>ye(r.departure_estimated??r.departure_planned),Ze=r=>ye(r.arrival_estimated??r.arrival_planned);function Qe(r,t){let e=(r?.legs??[]).filter(Boolean),s=[];return e.forEach((n,i)=>{let o=ge(n),a=Ze(n),l=o!=null&&a!=null?Math.max(0,(a-o)/6e4):0;s.push({kind:"leg",mode:n.mode,line:n.line??null,minutes:l,risky:!1});let h=e[i+1];if(!h)return;let d=ge(h);if(a==null||d==null)return;let m=(d-a)/6e4;m<=0||s.push({kind:"gap",mode:"",line:null,minutes:m,risky:n.mode!=="walk"&&h.mode!=="walk"&&m<t})}),s}function tr(r,t){let e=`flex-grow:${t};flex-basis:0;`;return r.kind==="gap"?e+(r.risky?`background:${f.red};`:"background:transparent;"):r.mode==="walk"?e+`background:${f.grey};border:1px dashed ${f.navy};`:e+`background:${ft(r.mode)};`}function er(r,t){let e=Qe(r,t),s=e.reduce((n,i)=>n+i.minutes,0);return c`<div class="strip">
    ${e.map(n=>{let i=s>0?n.minutes:1,o=n.kind==="gap"?`seg gap${n.risky?" risky":""}`:`seg${n.mode==="walk"?" walk":""}`;return c`<div class=${o} style=${tr(n,i)}></div>`})}
  </div>`}function rr(r,t){let e=r.departure_estimated??r.departure_planned,s=r.arrival_estimated??r.arrival_planned,n=o=>o?w(o,t):"\u2014",i=mt(r.occupancy);return c`<div class="leg-row">
    ${nt(r.mode,r.line,!!r.is_cancelled)}
    <span class=${r.is_cancelled?"struck":""}>
      ${r.origin?.name??""} ${n(e)} → ${r.destination?.name??""} ${n(s)}
    </span>
    ${r.is_cancelled?c`<span class="cancelled-label" style="color:${f.red}">${u.cancelled}</span>`:c`${W(!!r.is_realtime)}${i?c`<span class="occupancy">${i}</span>`:p}`}
  </div>`}function jt(r,t,e){let s=st(r),n=(r.options??[]).filter(Boolean);if(r.active===!1||n.length===0)return c`${s}${it(r,t,e)}`;let i=n[0],o=(i.legs??[]).filter(a=>a&&a.mode!=="walk");return c`${s}${er(i,r.min_transfer_minutes??0)}
    ${o.map(a=>rr(a,e))}
    ${n.slice(1,3).map(a=>Pt(a,t,e))}`}var _e=Math.PI/180,Ut=r=>Array.isArray(r)&&Number.isFinite(r[0])&&Number.isFinite(r[1]);function $e(r,t,e,s){let n=(r??[]).filter(Ut),i=t/2,o=e/2;if(n.length===0)return()=>[i,o];let a=n.reduce((v,E)=>v+E[0],0)/n.length,l=Math.cos(a*_e),h=v=>v*l,d=v=>-v,m=1/0,y=-1/0,_=1/0,b=-1/0;for(let[v,E]of n)m=Math.min(m,h(E)),y=Math.max(y,h(E)),_=Math.min(_,d(v)),b=Math.max(b,d(v));let R=y-m,Y=b-_,ot=Math.max(0,t-2*s),I=Math.max(0,e-2*s),C=[];if(R>0&&C.push(ot/R),Y>0&&C.push(I/Y),C.length===0)return()=>[i,o];let B=Math.min(...C),Ft=s+(ot-R*B)/2,_t=s+(I-Y*B)/2;return(v,E)=>!Number.isFinite(v)||!Number.isFinite(E)?[i,o]:[Ft+(h(E)-m)*B,_t+(d(v)-_)*B]}function It(r,t){let e=r??[];if(!Ut(t))return 0;let s=Math.cos(t[0]*_e),n=0,i=1/0;return e.forEach((o,a)=>{if(!Ut(o))return;let l=o[0]-t[0],h=(o[1]-t[1])*s,d=h*h+l*l;d<i&&(i=d,n=a)}),n}function ve(r,t,e){let s=Math.max(0,(r?.length??0)-1),n=a=>Math.min(s,Math.max(0,Math.round(a))),i=n(Number.isFinite(e)?e:0);if(t==null||!Number.isFinite(t))return{travelled:null,approach:null,rest:[0,s]};let o=n(t);return o<i?{travelled:[0,o],approach:[o,i],rest:[i,s]}:{travelled:[0,o],approach:null,rest:[Math.max(o,i),s]}}var zt=320,be=180,sr=16,nr="5 4",ir=60,or=180,$=r=>typeof r=="number"&&Number.isFinite(r);function ar(r,t,e){let s=r.tracking;if(s?.boarded)return s.arrival?`${u.onBoard} \xB7 ${u.arrive} ${w(s.arrival,e)}`:u.onBoard;let n=(r.options??[]).find(a=>a?.departure),i=s?.departure??n?.departure??null;if(!i)return null;let o=s&&$(s.stops_away)?` \xB7 ${s.stops_away} ${u.stopsAway}`:"";return`${U(i,t)} min${o}`}function lr(r,t,e){let s=ar(r,t,e);return s?c`<div class="answer leave-main">${s}</div>`:it(r,t,e)}var Bt=r=>c`<div class="message map-note">${r}</div>`;function Jt(r,t,e,s,n,i,o){if(!t)return p;let a=r.slice(t[0],t[1]+1);return a.length<2?p:S`<polyline class=${e} points=${a.map(l=>l.join(",")).join(" ")}
    fill="none" stroke=${s} stroke-width=${n} stroke-linecap="round"
    stroke-linejoin="round" stroke-dasharray=${i?nr:p}
    opacity=${o??p}></polyline>`}function cr(r,t,e){if(!r.updated||!Number.isFinite(new Date(r.updated).getTime()))return{chip:p,stale:!1};let s=pe(r.updated,t);return s>=or?{chip:c`<span class="gps-chip" style="color:${f.red}">${u.lastSeen} ${w(r.updated,e)}</span>`,stale:!0}:s>=ir?{chip:c`<span class="gps-chip" style="color:${f.grey}">${u.gps} ${Math.floor(s/60)} ${u.minAgo}</span>`,stale:!1}:{chip:c`<span class="gps-chip" style="color:var(--primary-text-color)">${u.gps} ${s} ${u.secAgo}</span>`,stale:!1}}function ur([r,t],e,s){let n=$(e)?S`<polygon class="bus-arrow" points="${r},${t-11} ${r-3.5},${t-6} ${r+3.5},${t-6}"
        fill=${f.red} transform="rotate(${e} ${r} ${t})"></polygon>`:p,i=s?S`<circle class="bus hollow" cx=${r} cy=${t} r="5" fill="none" stroke=${f.red} stroke-width="2"></circle>`:S`<circle class="bus" cx=${r} cy=${t} r="5" fill=${f.red}></circle>`;return S`${n}${i}`}function pr(r){return Math.min(zt-30,Math.max(30,r))}function xe(r,t,e){let s=st(r);if(r.active===!1)return c`${s}${Ht(r,t,e)}`;let n=lr(r,t,e);if(!(r.capabilities??[]).includes("vehicle_positions"))return c`${s}${n}${Bt(u.liveUnavailable)}`;let i=r.geometry,o=(Array.isArray(i?.points)?i.points:[]).filter(g=>Array.isArray(g)&&$(g[0])&&$(g[1]));if(!i||o.length<2)return c`${s}${n}${Bt(u.routeUnavailable)}`;let a=r.tracking??null,l=a?.vehicle&&$(a.vehicle.latitude)&&$(a.vehicle.longitude)?a.vehicle:null,h=(Array.isArray(a?.others)?a.others:[]).filter(g=>!!g&&$(g.latitude)&&$(g.longitude)),d=[...o,...l?[[l.latitude,l.longitude]]:[],...h.map(g=>[g.latitude,g.longitude])],m=$e(d,zt,be,sr),y=o.map(([g,x])=>m(g,x)),_=(Array.isArray(i.stops)?i.stops:[]).filter(Boolean),b=$(i.origin_index)?i.origin_index:-1,R=_[b],Y=R&&$(R.latitude)&&$(R.longitude)?It(o,[R.latitude,R.longitude]):0,ot=l?It(o,[l.latitude,l.longitude]):null,I=ve(o,ot,Y),C=!!i.approximate,B=_.map((g,x)=>{if(!$(g.latitude)||!$(g.longitude))return p;let[J,z]=m(g.latitude,g.longitude);return x===b?S`<rect class="origin-stop" x=${J-3.5} y=${z-3.5} width="7" height="7" fill=${f.orange}></rect>`:S`<circle class="stop" cx=${J} cy=${z} r="2.5" fill="var(--card-background-color, #fff)" stroke=${f.navy} stroke-width="1.2"></circle>`}),_t=[...new Set([0,b,_.length-1])].filter(g=>g>=0&&g<_.length).map(g=>{let x=_[g];if(!$(x.latitude)||!$(x.longitude))return p;let[J,z]=m(x.latitude,x.longitude);return S`<text class="stop-label" x=${pr(J)} y=${z>24?z-7:z+14}
      text-anchor="middle" font-size="9" fill="var(--secondary-text-color)" opacity="0.7">${x.name??""}</text>`}),v=h.map(g=>{let[x,J]=m(g.latitude,g.longitude);return S`<circle class="other-bus" cx=${x} cy=${J} r="3.5" fill=${f.grey}></circle>`}),E=l?cr(l,t,e):{chip:p,stale:!1},Se=l?ur(m(l.latitude,l.longitude),l.bearing??null,E.stale):p,we=C?S`<text class="approx-label" x=${zt-4} y=${be-4} text-anchor="end" font-size="9"
        fill="var(--secondary-text-color)">${u.approximate}</text>`:p;return c`${s}${n}
    <svg class="route" viewBox="0 0 320 180" width="100%" role="img" aria-label=${r.name??""}>
      ${Jt(y,I.travelled,"travelled",f.navy,2,C,.3)}
      ${Jt(y,I.rest,"rest",f.navy,2,C)}
      ${Jt(y,I.approach,"approach",f.orange,4,C)}
      ${B}${_t}${v}${Se}${we}
    </svg>
    ${l?E.chip:Bt(u.liveFrom)}`}function Ae(r){let t=r.find(n=>n.active);if(t)return t;let e=n=>{let i=n.next_active?Date.parse(n.next_active):NaN;return Number.isNaN(i)?1/0:i},s=null;for(let n of r)(s===null||e(n)<e(s))&&(s=n);return s}var yt=class{constructor(t,e,s,n){this._fetch=t;this._intervalMs=e;this._onData=s;this._onError=n;this._inFlight=!1;this._running=!1;this._visible=()=>document.visibilityState==="visible";this._onVisibility=()=>{!this._running||!this._visible()||(this._timer!==void 0&&clearInterval(this._timer),this._timerStart(),this._tick())}}start(){this._running||(this._running=!0,document.addEventListener("visibilitychange",this._onVisibility),this._timerStart(),this._visible()&&this._tick())}stop(){this._running=!1,document.removeEventListener("visibilitychange",this._onVisibility),this._timer!==void 0&&clearInterval(this._timer),this._timer=void 0}_timerStart(){this._timer=setInterval(()=>{this._visible()&&this._tick()},this._intervalMs)}async _tick(){if(!this._inFlight){this._inFlight=!0;try{let t=await this._fetch();this._running&&this._onData(t)}catch(t){this._running&&this._onError(t)}finally{this._inFlight=!1}}}};var dr=2e4,hr=3e4,mr=15e3,fr={leave_by:3,journey:4,board:4,map:6},D=class extends k{constructor(){super(...arguments);this._subs={};this._now=new Date;this._showJourney=!1;this._pollers=new Map;this._onVisibility=()=>{document.visibilityState==="visible"&&(this._now=new Date,this._tickStart())};this._toggleMap=()=>{this._showJourney=!this._showJourney}}connectedCallback(){super.connectedCallback(),this._startPolling()}disconnectedCallback(){super.disconnectedCallback(),this._stopPolling()}updated(e){e.has("hass")&&this.isConnected&&this._pollers.size===0&&this._startPolling()}_ids(){let e=this._config;return e?e.layout==="board"?e.board?[e.board]:[]:[...new Set(e.journeys??[])].slice(0,2):[]}_patch(e,s){let n=this._subs[e]??{error:!1,removed:!1};this._subs={...this._subs,[e]:{...n,...s}}}_startPolling(){if(!this.isConnected||!this.hass||!this._config)return;this._stopPolling();let e=this._config.layout==="board"?hr:dr;this._now=new Date,this._tickStart(),document.addEventListener("visibilitychange",this._onVisibility);for(let s of this._ids()){let n=new yt(()=>this.hass.callWS({type:"transit_commute/details",subentry_id:s}),e,i=>this._patch(s,{data:i,error:!1,removed:!1}),i=>{i?.code==="not_found"?(this._patch(s,{removed:!0,error:!1}),n.stop()):this._patch(s,{error:!0})});this._pollers.set(s,n),n.start()}}_tickStart(){this._tickTimer!==void 0&&clearInterval(this._tickTimer),this._tickTimer=setInterval(()=>{document.visibilityState==="visible"&&(this._now=new Date)},mr)}_stopPolling(){document.removeEventListener("visibilitychange",this._onVisibility);for(let e of this._pollers.values())e.stop();this._pollers.clear(),this._tickTimer!==void 0&&clearInterval(this._tickTimer),this._tickTimer=void 0}setConfig(e){let s=e?.layout??"leave_by";if(s==="board"){if(!e.board)throw new Error(u.chooseBoard)}else if(!e?.journeys||e.journeys.length===0)throw new Error(u.chooseJourney);this._config={...e,layout:s},this._subs={},this._showJourney=!1,this.isConnected&&this._startPolling()}getCardSize(){return fr[this._config?.layout??"leave_by"]??3}static async getStubConfig(e){let s=[];try{s=(await e.callWS({type:"transit_commute/list"}))?.items??[]}catch{s=[]}let n=s.find(a=>a.type==="journey");if(!n){let a=s.find(l=>l.type==="board");return a?{layout:"board",board:a.subentry_id}:{layout:"leave_by",journeys:[]}}let i=[n.subentry_id],o=n.pair_id?s.find(a=>a.type==="journey"&&a.pair_id===n.pair_id&&a!==n):void 0;return o&&i.push(o.subentry_id),{layout:"leave_by",journeys:i}}static getConfigElement(){return document.createElement("transit-commute-card-editor")}_tappable(e,s,n){return c`<div class="view-toggle-row">
        <button type="button" class="view-toggle" @click=${this._toggleMap}>${s}</button>
      </div>
      <div class=${e} @click=${this._toggleMap}>${n}</div>`}_renderJourney(e,s,n){switch(this._config?.layout){case"journey":return jt(e,s,n);case"map":return this._showJourney?this._tappable("journey-tap",u.showMap,jt(e,s,n)):this._tappable("map-tap",u.showJourney,xe(e,s,n));default:return me(e,s,n)}}_renderBoard(e,s,n){return fe(e,s,n,this._config?.max_departures??8)}_body(){let e=this._config,s=this._ids(),n=s.map(d=>this._subs[d]).filter(d=>!!d),i=n.filter(d=>!d.removed);if(s.length>0&&n.length===s.length&&i.length===0)return c`<div class="message">${u.removed}</div>`;let o=i.some(d=>d.error),a=o?c`<span class="chip" style="background:${f.grey}">${u.connectionLost}</span>`:p,l=this.hass,h;try{if(l)if(e.layout==="board"){let d=i[0]?.data;d&&d.type==="board"&&(h=this._renderBoard(d,this._now,l))}else{let d=i.map(y=>y.data).filter(y=>!!y&&y.type==="journey"),m=Ae(d);m&&(h=this._renderJourney(m,this._now,l))}}catch{h=void 0}if(!h){let d=o?u.unreachable:u.loading;return c`<div class="title">${u.title}</div><div class="message">${d}</div>`}return c`${a}${h}`}render(){return this._config?c`<ha-card>${this._body()}
      <div class="attribution">${u.attribution}</div></ha-card>`:p}};D.styles=ae,A([dt({attribute:!1})],D.prototype,"hass",2),A([L()],D.prototype,"_config",2),A([L()],D.prototype,"_subs",2),A([L()],D.prototype,"_now",2),A([L()],D.prototype,"_showJourney",2);customElements.get("transit-commute-card")||customElements.define("transit-commute-card",D);window.customCards=window.customCards||[];window.customCards.some(r=>r.type==="transit-commute-card")||window.customCards.push({type:"transit-commute-card",name:"Transit Commute",description:"Leave-by, journey, departure board and live map",preview:!0});export{D as TransitCommuteCard};
