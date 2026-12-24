// نقطة دخول الواجهة: توجيه بروابط نظيفة وربط المكونات
import { renderHeader, renderFooter, refreshHeader, initCart } from './components.js?v=31';
import { initCursorGlow, killScrollTriggers, playPageTransition } from './animations.js?v=32';
import {
  homePage, shopPage, productPage, collectionsPage, storyPage, contactPage, policyPage,
  checkoutPage, orderPage, notFoundPage, beginNav
} from './pages.js?v=32';
import { startRouter, parse } from './router.js?v=31';
import { isEn } from './i18n.js?v=31';

document.documentElement.classList.add('js');
document.documentElement.lang = isEn() ? 'en' : 'ar';
document.documentElement.dir = isEn() ? 'ltr' : 'rtl';
renderHeader();
renderFooter();
initCart();
initCursorGlow();

let first = true, routeSeq = 0;
async function route() {
  const seq = ++routeSeq;
  const { route, param } = parse();
  beginNav();
  killScrollTriggers();
  refreshHeader();
  const render = async () => { if (seq !== routeSeq) return; if (!first) window.scrollTo({ top: 0, behavior: 'instant' }); try {
    switch (route) {
      case '': await homePage(); break;
      case 'shop': await shopPage(); break;
      case 'product': await productPage(param); break;
      case 'collections': await collectionsPage(); break;
      case 'story': storyPage(); break;
      case 'contact': contactPage(); break;
      case 'policy': policyPage(param); break;
      case 'checkout': await checkoutPage(); break;
      case 'order': await orderPage(param); break;
      default: notFoundPage();
    }
  } catch (err) {
    console.error(err);
    document.getElementById('app').innerHTML = '<section class="section"><div class="wrap center"><p role="alert">Something went wrong / حدث خطأ غير متوقع</p></div></section>';
  } };
  if (first) await render(); else await playPageTransition(render);
  // بعد التنقل نقل التركيز لمحتوى الصفحة ليقرأه قارئ الشاشة، ولا نفعل ذلك عند أول تحميل
  if (seq === routeSeq) { if (!first) document.getElementById('app').focus({ preventScroll: true }); first = false; }
}
startRouter(route);
