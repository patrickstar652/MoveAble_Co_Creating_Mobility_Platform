import { ClipboardList, LayoutDashboard, TrendingUp, Truck, Users } from "lucide-react";

const cards = [
  {
    title: "今日訂單",
    value: "28",
    tone: "bg-blue-500",
    icon: ClipboardList,
  },
  {
    title: "在線司機",
    value: "12",
    tone: "bg-emerald-500",
    icon: Truck,
  },
  {
    title: "活躍乘客",
    value: "46",
    tone: "bg-amber-500",
    icon: Users,
  },
  {
    title: "本月趨勢",
    value: "+18%",
    tone: "bg-violet-500",
    icon: TrendingUp,
  },
];

export default function Overview() {
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="flex items-center gap-3 text-3xl font-black text-slate-900">
            <LayoutDashboard className="text-blue-600" />
            系統總覽
          </h1>
          <p className="mt-2 text-slate-500">
            這是一個可以先承接分析與管理入口的總覽頁，後續可再接真實資料。
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className={`rounded-2xl p-3 text-white ${card.tone}`}>
                    <Icon size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">
                      {card.title}
                    </p>
                    <p className="mt-1 text-3xl font-black text-slate-900">
                      {card.value}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-black text-slate-900">後續可接的內容</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-slate-50 p-5">
              <p className="text-sm font-semibold text-slate-500">分析面</p>
              <p className="mt-2 text-slate-700">
                可整合目的地分析、區域訂單分析、司機分析與乘客分析入口。
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-5">
              <p className="text-sm font-semibold text-slate-500">管理面</p>
              <p className="mt-2 text-slate-700">
                可整合司機、乘客、訂單、區域與服務管理的快速捷徑。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
