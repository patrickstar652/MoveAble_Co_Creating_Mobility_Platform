import React from 'react';
import { createPortal } from 'react-dom';
import { X, ShieldCheck } from 'lucide-react';

export default function PrivacyPolicyModal({ isOpen, onClose }) {
    if (!isOpen) return null;

    const modalContent = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-900/40">
            <div className="absolute inset-0" onClick={onClose}></div>
            <div className="relative w-full max-w-2xl bg-white rounded-[2rem] shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-[2rem]">
                    <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                        <ShieldCheck size={20} className="text-blue-600" /> 個資保護聲明
                    </h3>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto space-y-6 text-sm text-slate-600 leading-relaxed">
                    <section>
                        <h4 className="text-base font-bold text-slate-800 mb-2">《個人資料聲明告知事項》</h4>
                        <p>如您為未成年人（未滿十八歲），您將/已通知法定代理人（或監護人）瞭解並同意本告知事項，方得繼續使用本服務。當您繼續使用本服務時，即表示您的法定代理人（或監護人）已閱讀、瞭解並同意接受本告知事項之所有內容及其後修改變更。</p>
                    </section>

                    <section>
                        <h4 className="text-base font-bold text-slate-800 mb-2">個資蒐集目的：</h4>
                        <p>除以下項目，不另做其他用途：<br />行銷業務、廣告業務、課程、教育或訓練行政、活動、講座報名通知上述之相關業務或因契約、類契約關係或其他符合營業登記項目或組織章程所定之工作範圍內向您蒐集。</p>
                    </section>

                    <section>
                        <h4 className="text-base font-bold text-slate-800 mb-2">個資項目類別：</h4>
                        <p>姓名、電話、電子信箱、職業(如，財務人員)、職稱(如，科長)、公司名稱；部門；意見回饋；個人開戶狀況，或其他得以直接或間接識別您個人之資料。</p>
                    </section>

                    <section>
                        <h4 className="text-base font-bold text-slate-800 mb-2">個資利用期間地區及方式：</h4>
                        <ul className="list-none space-y-1">
                            <li>（一）期間：於【2024-05-13】之特定目的停止後2年或法令限制之期間內。</li>
                            <li>（二）地區：您的個人資料將使用於於中華民國境內及法令許可之範圍內。</li>
                            <li>（三）對象：我們基於共同行銷、交互運用客戶資料、合作推廣單位、業務往來機構、及其他依法可以調閱之單位或機關。</li>
                        </ul>
                    </section>

                    <section>
                        <h4 className="text-base font-bold text-slate-800 mb-2">當事人權利：</h4>
                        <p>依據個人資料保護法第3條，您可向我們行使下列權利：查詢、閱覽、複本、補充、更正、請求停止蒐集、請求停止處理、請求停止利用、請求刪除等權利。當您行使前述權利時，我們將可能向您收取閱覽個人資料或製給複製本之必要成本費用，且您行使上開權利，須符合個人資料保護法規定之相關要件。</p>
                    </section>

                    <section>
                        <h4 className="text-base font-bold text-slate-800 mb-2">不提供個人資料所致權益影響：</h4>
                        <p>基於上述原因而需蒐集、處理或利用您個人資料時，您可以選擇拒絕，惟若選擇不提供或是提供不完全或不正確資料時，或是提供後向我們請求刪除部分或全部個人資料時，我們基於法令之執行或風險管理等因素，我們將可能無法提供您所需的相關訊息或服務。</p>
                    </section>
                </div>

                {/* Footer */}
                <div className="p-5 border-t border-slate-100 bg-slate-50/50 rounded-b-[2rem] flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-md"
                    >
                        我已瞭解
                    </button>
                </div>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
}
