(function(){'use strict';
const contacts=Object.freeze({"hq":"hello@ola-hq.com","gdbu":"gdbu@ola-hq.com","collectibles":"collectibles@ola-hq.com","polaroid":"polaroid@ola-hq.com","cinema":"cinema@ola-hq.com","fc":"fc@ola-hq.com","partnerships":"partnerships@ola-hq.com","events":"events@ola-hq.com","support":"support@ola-hq.com","orders":"orders@ola-hq.com","press":"press@ola-hq.com"});
for(const link of document.querySelectorAll('[data-business-contact]')){const key=link.getAttribute('data-business-contact');if(!Object.prototype.hasOwnProperty.call(contacts,key))continue;link.href='mailto:'+contacts[key];link.textContent=contacts[key];}
})();
