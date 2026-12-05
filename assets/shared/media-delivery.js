import {createMediaDelivery} from './media-delivery-core.js?v=r2-inactive1';
// INACTIVE. Only the verified build projection may generate an enabled resolver.
export const mediaDelivery=createMediaDelivery({root:new URL('../../',import.meta.url),enabled:false});
