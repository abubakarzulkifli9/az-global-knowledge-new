(function(){
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const page=$('main')?.dataset.page||'', category=$('main')?.dataset.category||'';
const articles=Array.isArray(window.AZ_ARTICLES)?window.AZ_ARTICLES:[];
const langSelect=$('#language-select'); let translations={};
try{const saved=localStorage.getItem('az-language')||'en'; if(langSelect){langSelect.value=saved;}}catch(e){}
fetch('assets/translations.json').then(r=>r.json()).then(d=>{translations=d;applyLanguage(langSelect?.value||'en')}).catch(()=>{});
function applyLanguage(lang){const dict=translations[lang]||translations.en||{};$$('[data-i18n]').forEach(el=>{const k=el.dataset.i18n;if(dict[k]){el.textContent=dict[k];el.lang=lang;el.dir=lang==='ar'?'rtl':'ltr'}});const keys=['home','about','islam','science','technology','education','world','history','business','society','arts','dictionary','assistant','contact'];$$('.primary-nav a').forEach((a,i)=>{if(dict[keys[i]]){a.textContent=dict[keys[i]];a.lang=lang;a.dir=lang==='ar'?'rtl':'ltr'}});const s=$('#search-input');if(s&&dict.search)s.placeholder=dict.search;}
langSelect?.addEventListener('change',()=>{try{localStorage.setItem('az-language',langSelect.value)}catch(e){}applyLanguage(langSelect.value)});
const menu=$('.menu-toggle'),nav=$('#primary-nav');menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'Close':'Menu'});
$('#year')&&($('#year').textContent=new Date().getFullYear());const back=$('#back-to-top');window.addEventListener('scroll',()=>back?.classList.toggle('visible',window.scrollY>500));back?.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function card(a){return `<article class="article-item"><div><small>${esc(a.category||'Article')}</small><p>${esc(a.date||'')}</p></div><div><h3><a href="article-${encodeURIComponent(a.id)}.html">${esc(a.title)}</a></h3><p>${esc(a.summary||'')}</p><p><small>By ${esc(a.author||'Editorial Desk')}</small></p></div></article>`}
function render(target,list){if(!target)return;target.innerHTML=list.length?list.map(card).join(''):'<p>No articles are available in this collection yet.</p>'}
const featured = [...new Set(articles.map(article => article.category))]
  .map(topic => articles.find(article => article.category === topic));
render($('#latest-articles'), featured);
if (page === 'category') render($('#category-articles'), articles.filter(article => article.category === category));
function search(q){const t=q.trim().toLowerCase();return t?articles.filter(a=>[a.title,a.summary,a.category,(a.content||'').replace(/<[^>]*>/g,'')].join(' ').toLowerCase().includes(t)):[]}
$('#site-search')?.addEventListener('submit',e=>{e.preventDefault();const q=$('#search-input').value;const results=search(q),box=$('#search-results');box.innerHTML=results.length?`<p role="status">${results.length} matching article${results.length===1?'':'s'} found.</p>`+results.map(card).join(''):'<p role="status">No matching articles. Try another keyword.</p>'});
if(page==='article'){
 const id=new URLSearchParams(location.search).get('id'),a=articles.find(x=>x.id===id),view=$('#article-view');
 if(a&&view){document.title=a.title+' | AZ GLOBAL KNOWLEDGE';const refs=(a.references||[]).map(r=>`<li><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)}</a></li>`).join('');
 const terms=(a.keyTerms||[]).map(x=>`<li>${esc(x)}</li>`).join(''),goals=(a.learningObjectives||[]).map(x=>`<li>${esc(x)}</li>`).join(''),qs=(a.questions||[]).map(x=>`<li>${esc(x)}</li>`).join('');
 const related=articles.filter(x=>x.category===a.category&&x.id!==a.id).slice(0,4);render($('#related-articles'),related);
 view.innerHTML=`<header class="article-header"><span class="eyebrow">${esc(a.category)} · KNOWLEDGE ARTICLE</span><h1>${esc(a.title)}</h1><p class="article-meta">By ${esc(a.author)} · Published ${esc(a.date)} · ${Math.max(2,Math.ceil((a.content||'').replace(/<[^>]*>/g,' ').split(/\s+/).length/220))} min read</p><p class="article-summary">${esc(a.summary)}</p></header><div class="article-learning"><div><h2>What you will learn</h2><ul>${goals}</ul></div><div><h2>Key terms</h2><ul class="term-list">${terms}</ul></div></div><div class="article-content">${a.content||''}</div><section class="learning-check"><h2>Check your understanding</h2><ol>${qs}</ol></section><section class="references"><h2>Further reading and references</h2><p>These links are starting points for further study. Check the source itself and the relevant section before citing it in formal work.</p><ol>${refs||'<li>No references listed.</li>'}</ol></section><p class="editorial-note">Editorial note: This is an introductory educational explainer, not a peer-reviewed research paper. Please report factual errors through the <a href="contact.html">contact page</a>.</p>`;
 }else if(view){view.innerHTML='<h1>Article not found</h1><p>This article may have been moved or removed. <a href="index.html">Return to the homepage</a>.</p>'}
}
 $('#print-article')?.addEventListener('click',()=>window.print());$('#copy-article-link')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('#copy-article-link').textContent='Link copied'}catch(e){$('#copy-article-link').textContent='Copy unavailable'}});
})();
