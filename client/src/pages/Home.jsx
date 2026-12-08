import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import Header from "../components/Header";
import Footer from "../components/Footer";
import ProductCard from "../components/ProductCard";
import CustomOrderCard from "../components/CustomOrderCard";
import CustomOrderModal from "../components/CustomOrderModal";
import Carousel from "../components/Carousel";
import useAuth from "../hooks/useAuth";

const apiEndpoint = import.meta.env.VITE_API_URL || "";
const CATEGORY_SKELETON_COUNT = 8;
const PRODUCT_SKELETON_COUNT = 8;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3e9d24] focus-visible:ring-offset-2";

// ---------- Skeletons (can be moved to components/ later) ----------
const CategorySkeleton = () => (
  <div className="flex flex-col items-center animate-pulse">
    <div className="w-16 h-16 bg-gray-200 rounded-full" />
    <div className="h-4 w-12 bg-gray-200 rounded mt-2" />
  </div>
);

const ProductSkeleton = () => (
  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex flex-col space-y-3 animate-pulse">
    <div className="w-full h-48 bg-gray-200 rounded-lg" />
    <div className="h-4 bg-gray-200 rounded w-3/4" />
    <div className="h-4 bg-gray-200 rounded w-1/2" />
    <div className="flex justify-between items-center pt-2">
      <div className="h-5 bg-gray-200 rounded w-1/3" />
      <div className="h-8 w-8 bg-gray-200 rounded-full" />
    </div>
  </div>
);

// ---------- Data hook ----------
function useHomeData() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const getData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [categoriesRes, productsRes] = await Promise.all([
          axios.get(`${apiEndpoint}/categories`, { signal: controller.signal }),
          axios.get(`${apiEndpoint}/products/top`, {
            signal: controller.signal,
          }),
        ]);

        setCategories(categoriesRes.data);
        setProducts(productsRes.data);
      } catch (err) {
        if (axios.isCancel(err)) return;
        console.error("Failed to load home page data:", err);
        setError("Failed to load content. Please try again later.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    getData();
    return () => controller.abort();
  }, []);

  return { products, categories, loading, error };
}

// ---------- Page ----------
export default function Home() {
  const { user } = useAuth();
  const { products, categories, loading, error } = useHomeData();
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  const handleOpenCustomOrder = () => {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    setIsCustomModalOpen(true);
  };

  const handleCloseCustomOrder = () => setIsCustomModalOpen(false);

  if (loginPromptOpen && !user) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-gray-100 shadow-xs p-8 text-center">
            <h1 className="text-xl font-bold text-gray-900 mb-2">
              Log in required
            </h1>
            <p className="text-xs text-gray-500 mb-6">
              Log in to place and manage custom orders.
            </p>
            <button
              type="button"
              onClick={() => {
                window.location.href = `${apiEndpoint}/auth/google`;
              }}
              className={`w-full bg-[#3e9d24] text-white font-bold py-3 rounded-xl hover:bg-[#2f7d1b] transition-colors cursor-pointer ${focusRing}`}
            >
              Continue with Google
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <Carousel />

      {/* Category Bar */}
      <section className="bg-white border-b border-gray-200/70 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-5">
          <div className="grid grid-cols-4 md:grid-cols-8 gap-4">
            {loading
              ? Array.from({ length: CATEGORY_SKELETON_COUNT }).map((_, i) => (
                  <CategorySkeleton key={i} />
                ))
              : categories.map((category) => (
                  <Link
                    key={category.id}
                    to={`/products?category=${category.id}`}
                    className="flex flex-col items-center group cursor-pointer"
                  >
                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gray-50 rounded-full overflow-hidden ring-1 ring-gray-200 group-hover:ring-2 group-hover:ring-[#3e9d24] transition-all duration-300 transform group-hover:-translate-y-0.5">
                      <img
                        src={category.image_url}
                        alt={category.name || "Category image"}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="text-xs sm:text-sm font-semibold mt-2 text-gray-700 group-hover:text-[#3e9d24] transition-colors text-center">
                      {category.name}
                    </span>
                  </Link>
                ))}
          </div>
        </div>
      </section>

      {/* Main Product Feed */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 py-8 flex flex-col space-y-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-center text-sm font-medium">
            {error}
          </div>
        )}

        <section>
          <h3 className="text-2xl font-bold text-gray-800 mb-6">
            Trending Products
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {loading ? (
              Array.from({ length: PRODUCT_SKELETON_COUNT }).map((_, i) => (
                <ProductSkeleton key={i} />
              ))
            ) : (
              <>
                <CustomOrderCard onOpen={handleOpenCustomOrder} />
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </>
            )}
          </div>

          {!loading && !error && products.length === 0 && (
            <p className="text-center text-gray-500 text-sm mt-6">
              No trending products yet. Check back soon!
            </p>
          )}
        </section>
      </main>

      {/* Modal at page level so it covers the screen */}
      <CustomOrderModal
        isOpen={isCustomModalOpen}
        onClose={handleCloseCustomOrder}
        user={user}
      />

      <Footer />
    </div>
  );
}
