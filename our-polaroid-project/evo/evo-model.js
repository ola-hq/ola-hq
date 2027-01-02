import {mediaDelivery} from '../../assets/shared/media-delivery.js?v=r2-inactive1';
export function filterPhotos(photos,{moment='',year='',query=''}={}) {
  const needle=query.trim().toLocaleLowerCase();
  return photos.filter(p=>(!moment||p.moment===moment)&&(!year||String(p.year)===String(year))&&(!needle||[p.alt,p.story,p.location,p.date].join(' ').toLocaleLowerCase().includes(needle)));
}

export function mediaURL(path,base) {
  const url=new URL(mediaDelivery.canonical(path,base)),root=new URL('./',base);
  if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname)||!/^\/?(?:.*\/)?(?:photos|thumbs)\/evo-[a-f0-9]{12}\.jpg$/.test(url.pathname))throw Error('Invalid collection media');
  return mediaDelivery.url(url.href,base);
}
