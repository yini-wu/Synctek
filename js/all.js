/* 全站 JS 入口：每頁只引入這一份 <script type="module" src="js/all.js"></script>
   功能寫在 js/modules/，一個功能一個檔案；新增功能後在這裡加一行 import。
   layout 要放最後：其他功能先登記好，才開始載入頁首、頁尾。 */
import './modules/go-main.js';        /* 跳到主要內容、導盲磚快速鍵 */
import './modules/empty-link.js';     /* 還沒有網址的 # 連結不跳回頂端 */
import './modules/current-page.js';   /* 選單標示目前所在單元 */
import './modules/site-head.js';      /* 頁首收起、出現、深藍區變色 */
import './modules/nav-drawer.js';     /* 手機選單 */
import './modules/desktop-view.js';   /* 手機切換成電腦版 */
import './modules/btn-top.js';        /* 置頂按鈕 */
import './modules/show-more.js';      /* 列表：顯示更多 */
import './modules/tabs.js';           /* 頁籤 */
import './modules/list-filter.js';    /* 成功案例：類型與所在地篩選，要在 show-more、tabs 之後 */
import './modules/card-press.js';     /* 案例卡片：手機按下掀角 */
import './modules/feature-picker.js'; /* 首頁：主打案例切換 */
import './modules/line-motion.js';    /* 首頁、頁尾：裝飾連線，捲到時漂移 5 秒 */
import './modules/play-once.js';      /* 首頁：裝飾動態捲到時播一次 */
import './modules/section-nav.js';    /* 首頁：選單跟著區塊亮、點選單跳到區塊 */
import './modules/cover-peel.js';     /* 首頁：紙角掀過 60% 自動捲到下一區 */
import './modules/home-intro.js';     /* 首頁：進場動畫 */
import './modules/page-peel.js';      /* 關於辛太：發展歷程翻頁 */
import './modules/job-demo.js';       /* 加入我們：預覽職缺數，正式串接時移除；要在 fold 之前 */
import './modules/fold.js';           /* 展開收合，一次開一個 */
import './modules/job-seat.js';       /* 加入我們：紙娃娃的空位跟著職缺變 */
import './modules/copy-text.js';      /* 複製文字 */
import './modules/combo-box.js';      /* 表單：可打字也可挑選的系統名稱 */
import './modules/file-drop.js';      /* 表單：選檔、拖放、貼上 */
import './modules/form-check.js';     /* 表單：檢查、送出、收執聯 */
import './modules/form-demo.js';      /* 表單：示範的驗證碼與送出結果，正式串接時換掉；要在 form-carry 之前 */
import './modules/form-carry.js';     /* 表單：帶入聊天的內容 */
import './modules/chat.js';           /* AI 聊天：開合、對話、語音畫面 */
import './modules/chat-demo.js';      /* AI 聊天：示範回答，正式串接時換掉 */
import './modules/layout.js';         /* 載入共用區塊，完成後派發 layout:loaded */
