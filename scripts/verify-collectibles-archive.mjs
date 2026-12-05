import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

export const PUBLIC_FIELDS = new Set('athlete_portrait attribute_states autograph base_card brand card_number case_hit club commerce competition condition_status country display_note grade_claim grading image_verification images insert_name insert_status league manufacturer national_team navigation_conflict one_of_one parallel_color parallel_context parallel_finish parallel_pattern parallel_validation player position print_run product public_id relic rookie_claim rookie_verified season serial_number serial_numerator short_print sport story subset team tier variation variation_status verification'.split(' '));
const attributeFields = new Set('brand base_card insert_status autograph relic variation_status parallel_color parallel_pattern parallel_finish parallel_validation print_run serial_numerator one_of_one short_print case_hit grading condition_status national_team image_verification availability'.split(' '));
const requireThat = (ok,message) => { if(!ok) throw Error('Collectibles public catalog: '+message); };
export function validatePublicCatalog(catalog,policy) {
  requireThat(Object.keys(catalog).every(k=>['schema','mode','items','bundles','stories','notice'].includes(k)),'unapproved root field');
  requireThat(catalog.schema==='ola-public-collection-v1' && catalog.mode==='public','wrong data contract');
  requireThat(catalog.items?.length===1782 && policy.record_count===1782,'approved checkpoint count changed');
  requireThat(new Set(catalog.items.map(x=>x.public_id)).size===1782,'duplicate public record identifiers');
  for(const item of catalog.items) {
    requireThat(Object.keys(item).every(k=>PUBLIC_FIELDS.has(k)),'unapproved item field');
    for(const [key,value] of Object.entries(item)) if(!['athlete_portrait','attribute_states','parallel_context','images','commerce','story','rookie_verified','navigation_conflict'].includes(key)) requireThat(value===null || typeof value==='string','unexpected nested value');
    requireThat(/^COL-[A-F0-9]{16}$/.test(item.public_id),'internal/raw identifier');
    requireThat(item.commerce===null && item.story===null,'unapproved sale/story content');
    requireThat(Array.isArray(item.images) && item.images.length<=1,'unreviewed image set');
    for(const im of item.images) {
      const listing=im.source_type==='listing_reference',cropped=Object.hasOwn(im,'crop_viewport_xywh');
      requireThat(!cropped || listing,'lot viewport requires listing reference');
      const keys=('url sha256 side source_type display_label finish_not_certified condition_not_certified source_name source_url width height '+(listing?'copy_identity_unverified grade_not_certified physical_receipt_not_certified stock_not_certified':'not_owned_copy')+(cropped?' crop_viewport_xywh':'')).split(' ');
      requireThat(Object.keys(im).length===keys.length && Object.keys(im).every(k=>keys.includes(k)),'unapproved card image field');
      requireThat(/^assets\/cards\/[a-f0-9]{64}\.(jpg|png|webp)$/.test(im.url) && im.sha256===im.url.match(/[a-f0-9]{64}/)?.[0],'private/external or unhashed card image');
      requireThat(im.side==='front' && (listing?im.display_label===(cropped?'Listing lot-photo crop reference · physical copy unverified':'Listing photo reference · physical copy unverified'):im.source_type==='design_reference' && im.display_label==='Card design reference · different copy'),'unapproved image classification');
      requireThat((listing?im.copy_identity_unverified===true && im.grade_not_certified===true && im.physical_receipt_not_certified===true && im.stock_not_certified===true:im.not_owned_copy===true) && im.finish_not_certified===true && im.condition_not_certified===true,'unverified copy/receipt/stock/grade/finish/condition assertion');
      requireThat(Number.isInteger(im.width) && Number.isInteger(im.height) && Math.min(im.width,im.height)>=140 && Math.max(im.width,im.height)>=200,'unreviewed image dimensions');
      if(cropped) {
        const v=im.crop_viewport_xywh;
        requireThat(Number.isSafeInteger(im.width) && Number.isSafeInteger(im.height) && Array.isArray(v) && v.length===4 && v.every(Number.isSafeInteger),'invalid lot viewport integers');
        const [x,y,w,h]=v;
        requireThat(x>=0 && y>=0 && Math.min(w,h)>=140 && Math.max(w,h)>=200 && x+w<=im.width && y+h<=im.height,'lot viewport outside source or below image minimum');
      }
      requireThat((im.source_name==='SportsCardsPro card reference' && im.source_url==='https://www.sportscardspro.com/') || (im.source_name==='eBay listing photograph' && im.source_url==='https://www.ebay.com/') || (!listing && im.source_name==='eBay product-page reference' && im.source_url==='https://www.ebay.com/') || (!listing && im.source_name==='Sammelgeist card reference' && im.source_url==='https://sammelgeist.de/') || (!listing && im.source_name==='Refractor card reference' && im.source_url==='https://refractor.cards/') || (!listing && im.source_name==='Harbour Collectables card reference' && im.source_url==='https://harbourcollectables.com.au/') || (!listing && im.source_name==='Euro Soccer Cards sticker reference' && im.source_url==='https://www.euro-soccer-cards.com/') || (im.source_name==='Sports Card Investor card reference' && im.source_url==='https://www.sportscardinvestor.com/'),'unapproved source attribution');
      requireThat(!listing || (im.source_name==='eBay listing photograph' && im.source_url==='https://www.ebay.com/'),'listing reference must retain safe original source credit');
      requireThat(item.image_verification===(listing?'listing_reference_copy_unverified':'design_reference_not_owned_copy') && item.attribute_states?.image_verification==='reference_only','image incorrectly marked verified');
      const approved=policy.card_image_publication?.approved_records?.find(x=>x.public_id===item.public_id);
      requireThat(approved?.url===im.url && approved?.sha256===im.sha256,'image assignment not in reviewed batch');
      requireThat((approved?.source_type||'design_reference')===im.source_type,'image class not in reviewed assignment');
      requireThat(approved && Object.hasOwn(approved,'crop_viewport_xywh')===cropped && (!cropped || JSON.stringify(approved.crop_viewport_xywh)===JSON.stringify(im.crop_viewport_xywh)),'lot viewport not in reviewed assignment');
    }
    requireThat(Object.keys(item.attribute_states||{}).every(k=>attributeFields.has(k)),'unapproved nested attribute');
    requireThat(Object.keys(item.parallel_context||{}).every(k=>['manufacturer','product','season','recorded_name','checklist_validation'].includes(k)),'unapproved nested context');
    const p=item.athlete_portrait;
    if(p) {
      const keys='creator license license_url source_url identity_source url source_type not_a_card_photo display_label credit_label use'.split(' ');
      requireThat(Object.keys(p).every(k=>keys.includes(k)),'unapproved portrait field');
      requireThat(/^assets\/athletes\/[a-f0-9]{64}\.(jpg|png|webp)$/.test(p.url),'private/external portrait endpoint');
      requireThat(/^CC BY(?:-SA)? [1-4]\.0$|^CC0$|^Public domain$/i.test(p.license) && p.license_url.startsWith('https://creativecommons.org/'),'image rights unverified');
      requireThat(p.source_url.startsWith('https://commons.wikimedia.org/wiki/File:') && p.creator && p.not_a_card_photo===true,'portrait provenance incomplete');
    }
  }
  const batch=policy.card_image_publication;
  const sourceTypes=batch?.source_type==='design_reference'?['design_reference']:batch?.source_type==='reviewed_references' && Array.isArray(batch.source_types) && JSON.stringify(batch.source_types)==='["design_reference","listing_reference"]'?batch.source_types:[];
  const withdrawn=batch?.latest_batch_withdrawn_public_ids??[];
  requireThat(Array.isArray(withdrawn) && withdrawn.length<=100 && new Set(withdrawn).size===withdrawn.length && withdrawn.every(id=>/^COL-[A-F0-9]{16}$/.test(id) && catalog.items.some(x=>x.public_id===id && x.images.length===0)),'invalid reviewed image withdrawal');
  requireThat(Number.isInteger(batch?.record_count) && batch.record_count>=100 && batch.record_count<=1782 && Number.isInteger(batch.latest_batch_size) && batch.latest_batch_size>0 && batch.latest_batch_size<=100 && batch.previous_published_image_records+batch.latest_batch_size-withdrawn.length===batch.record_count && sourceTypes.length>0 && batch.third_party_license==='not_established','unreviewed card-reference publication policy');
  requireThat(batch.approved_records?.length===batch.record_count && new Set(batch.approved_records.map(x=>x.public_id)).size===batch.record_count,'duplicate or incomplete image approval set');
  const pictured=catalog.items.filter(x=>x.images.length);
  requireThat(pictured.every(x=>sourceTypes.includes(x.images[0].source_type)),'image class absent from publication policy');
  requireThat(batch.approved_records.every(x=>Object.keys(x).every(k=>['public_id','url','sha256','source_type','crop_viewport_xywh'].includes(k))),'private or unexpected image approval field');
  requireThat(pictured.length===batch.record_count && new Set(pictured.map(x=>x.images[0].sha256)).size===batch.unique_assets,'image publication scope changed');
  for(const field of ['bundles','stories'])requireThat(catalog[field]?.length===0,'unreviewed public content');
  requireThat(!/"(?:cost\w*|price\w*|seller|order_number|receipt\w*|owner_id|notes|storage|pc_tags|owner_context)"\s*:/i.test(JSON.stringify(catalog)),'private financial/operational field leaked');
  return true;
}

// Protect the recovered product, not merely a responding doorway URL.
export function verifyCollectiblesArchive() {
  const read = p => readFileSync('collectibles/' + p, 'utf8');
  const html = read('index.html'), controller = read('showroom.js');
  const requireThat = (ok, message) => { if (!ok) throw Error('Collectibles Archive release gate: ' + message); };
  for (const name of ['Discover', 'Collection Archive', 'Nations', 'Lounge', 'Featured', 'Shop']) requireThat(html.includes(name), 'missing established navigation ' + name);
  for (const name of ['public-core.js', 'archive-visual.js', 'showroom.js', 'brand-wave.css']) requireThat(html.includes(name), 'missing original runtime ' + name);
  requireThat(controller.includes('collection-entry-title') && controller.includes('Open Collection Archive') && controller.includes('function lounge()'), 'full Archive-first experience replaced');
  requireThat(html.includes('https://ola-hq.github.io/ola-hq/'), 'canonical HQ return missing');
  for (const marker of ['consumer-preview.js', '.ts.net', 'localhost', '127.0.0.1', 'LOCAL PREVIEW']) requireThat(!html.includes(marker), 'private or retired entry marker ' + marker);
  const catalog = JSON.parse(read('catalog.json'));
  const policy=JSON.parse(read('catalog-policy.json'));
  validatePublicCatalog(catalog,policy);
  requireThat(createHash('sha256').update(readFileSync('collectibles/catalog.json')).digest('hex')===policy.catalog_sha256,'reviewed catalog bytes changed');
  for(const p of new Map(catalog.items.filter(x=>x.athlete_portrait).map(x=>[x.athlete_portrait.url,x.athlete_portrait])).values()) {
    requireThat(createHash('sha256').update(readFileSync('collectibles/'+p.url)).digest('hex')===p.url.match(/[a-f0-9]{64}/)[0],'licensed portrait bytes changed');
  }
  for(const im of new Map(catalog.items.flatMap(x=>x.images).map(im=>[im.url,im])).values()) {
    requireThat(createHash('sha256').update(readFileSync('collectibles/'+im.url)).digest('hex')===im.sha256,'reviewed card reference bytes changed');
  }
  const walk = folder => readdirSync(folder, {withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(join(folder,e.name)) : [join(folder,e.name)]);
  const approvedCardPaths=new Set(catalog.items.flatMap(item=>item.images.map(im=>'collectibles/'+im.url)));
  for(const file of walk('collectibles/assets/cards')) requireThat(approvedCardPaths.has(file),'unreviewed orphan card image in public tree');
  for (const file of walk('collectibles')) {
    requireThat(!/\.(?:sqlite3?|db|py|zip|csv)$/i.test(file), 'private source/export in public tree');
    if (/\.(?:html|js|json|css|svg|txt)$/i.test(file)) requireThat(!/tail1b5f63|\/Users\/jonathan|CAP-\d{8}-|CARD-[A-F0-9]{12,}/.test(readFileSync(file,'utf8')), 'private data or local path in public tree');
  }
  return true;
}
