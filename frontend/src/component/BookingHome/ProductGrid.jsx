import React from "react";
import { Loader2, ShoppingBag } from "lucide-react";

const ProductGrid = ({ products, isLoading }) => {
    if (isLoading) {
        return (
            <div className="col-span-full flex justify-center py-20">
                <Loader2 className="animate-spin text-blue-500" size={32} />
            </div>
        );
    }

    if (products.length === 0) {
        return (
            <div className="col-span-full flex flex-col items-center justify-center py-20 text-slate-400">
                <ShoppingBag size={48} className="mb-4 opacity-20" />
                <p className="font-bold">目前暫無加值服務內容</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map(product => (
                <div key={product.product_id} className="bg-white rounded-3xl p-5 shadow-xl shadow-slate-200/50 border border-slate-100 group hover:-translate-y-1 transition-all duration-300">
                    <div className="aspect-square rounded-2xl bg-slate-100 mb-4 overflow-hidden">
                        {product.product_image_url ? (
                            <img src={product.product_image_url} alt={product.product_name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                                <ShoppingBag size={48} />
                            </div>
                        )}
                    </div>
                    <h4 className="font-bold text-slate-800 mb-1">{product.product_name}</h4>
                    <p className="text-xs text-slate-500 mb-4 line-clamp-2 h-8">{product.product_description}</p>
                    <div className="flex items-center justify-between">
                        <div className="text-blue-600 font-black text-lg">${product.price}</div>
                        <button className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-600 hover:text-white transition-all">
                            立即訂購
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default ProductGrid;
