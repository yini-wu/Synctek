/* 後台 JS 入口：後台每頁只引入這一份 <script type="module" src="../js/admin.js"></script>
   功能寫在 js/modules/，跟前台共用同一個資料夾；這裡只 import 後台用得到的。 */
import './vendor/bootstrap.bundle.min.js'; /* Bootstrap 5.3.9：視窗（window.bootstrap） */
import './modules/go-main.js';        /* 跳到主要內容 */
import './modules/empty-link.js';     /* 還沒有網址的 # 連結不跳回頂端 */
import './modules/current-page.js';   /* 選單標示目前所在單元 */
import './modules/site-head.js';      /* 頁首收起、出現、深藍區變色 */
import './modules/nav-drawer.js';     /* 手機選單 */
import './modules/btn-top.js';        /* 置頂按鈕 */
import './modules/tabs.js';           /* 頁籤：左右鍵切換 */
import './modules/tab-load.js';       /* 列表：切換頁籤時換掉下方內容 */
import './modules/filter-fold.js';    /* 列表：手機的篩選收合 */
import './modules/show-password.js';  /* 顯示密碼 */
import './modules/required-check.js'; /* 送出前檢查漏填 */
import './modules/combo-box.js';      /* 處理人：可輸入也可挑選 */
import './modules/photo-viewer.js';   /* 放大截圖 */
import './modules/delete-confirm.js'; /* 刪除確認 */
import './modules/session-modal.js';  /* 登入逾時視窗 */
import './modules/record-form.js';    /* 處理狀態與紀錄：不換頁儲存 */
import './modules/edit-demo.js';      /* 預覽用：編輯頁的儲存、刪除與各狀態，串接時移除；要在下面八支之前 */
import './modules/account-demo.js';   /* 預覽用：帳號列表、編輯帳號、頁首姓名，串接時移除；也要在下面幾支之前 */
import './modules/chat-admin-demo.js'; /* 預覽用：AI 對話三頁、選單件數，串接時移除；也要在下面幾支之前 */
import './modules/skip-answer.js';    /* 補答案：這題不用補 */
import './modules/file-drop.js';      /* 編輯頁：附件、功能截圖 */
import './modules/photo-pick.js';     /* 編輯頁：選一張圖片並預覽 */
import './modules/edit-rows.js';      /* 編輯頁：可以增減的列 */
import './modules/editor-panel.js';   /* 編輯消息：編輯器外觀 */
import './modules/switch-hint.js';    /* 編輯頁：開關下面的說明 */
import './modules/live-text.js';      /* 編輯職缺：前台會顯示成 */
import './modules/password-fold.js';  /* 編輯帳號：重設、修改密碼 */
import './modules/edit-form.js';      /* 編輯頁：檢查與儲存 */
import './modules/publish-date.js';   /* 編輯頁：發布日期與按鈕文字 */
import './modules/admin-demo.js';     /* 用 ?state= 預覽各狀態，正式串接時移除；要在 required-check 之後 */
import './modules/list-demo.js';      /* 預覽用：列表的頁籤、搜尋、換頁，串接時移除 */
import './modules/job-list-demo.js';  /* 預覽用：職缺列表的頁籤與排序，串接時移除；要在 row-order 之前 */
import './modules/row-order.js';      /* 列表：上移、下移；要在 list-demo 之後 */
import './modules/detail-demo.js';    /* 預覽用：詳細頁的儲存、刪除與各狀態，串接時移除；要在 record-form 等之後 */
import './modules/layout.js';         /* 載入頁首、頁尾，要放最後 */
