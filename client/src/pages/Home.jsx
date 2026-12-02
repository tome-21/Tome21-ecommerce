import { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import ProductCard from "../components/ProductCard";
import CustomOrderCard from "../components/CustomOrderCard";
import CustomOrderModal from "../components/CustomOrderModal";
import axios from "axios";
import { Link } from "react-router-dom";
import Carousel from "../components/Carousel";

const apiEndpoint = import.meta.env.VITE_API_URL;

// Reusable Category Skeleton Component
const CategorySkeleton = () => (
  <div className="flex flex-col items-center animate-pulse">
    <div className="w-16 h-16 bg-gray-200 rounded-full"></div>
    <div className="h-4 w-12 bg-gray-200 rounded mt-2"></div>
  </div>
);

// Reusable Product Card Skeleton Component
const ProductSkeleton = () => (
  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex flex-col space-y-3 animate-pulse">
    <div className="w-full h-48 bg-gray-200 rounded-lg"></div>
    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
    <div className="flex justify-between items-center pt-2">
      <div className="h-5 bg-gray-200 rounded w-1/3"></div>
      <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
    </div>
  </div>
);

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);

  useEffect(() => {
    const getData = async () => {
      try {
        setLoading(true);
        const [categoriesRes, productsRes] = await Promise.all([
          axios.get(`${apiEndpoint}/categories`),
          axios.get(`${apiEndpoint}/products/top`),
        ]);

        setCategories(categoriesRes.data);
        setProducts(productsRes.data);
      } catch (err) {
        console.error("Failed to load home page data:", err);
        setError("Failed to load content. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    getData();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <Carousel />

      {/* Category Bar */}
      <section className="bg-white border-b border-gray-200/70 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-5">
          <div className="grid grid-cols-4 md:grid-cols-8 gap-4">
            {loading
              ? Array.from({ length: 8 }).map((_, index) => (
                  <CategorySkeleton key={index} />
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
              Array.from({ length: 8 }).map((_, index) => (
                <ProductSkeleton key={index} />
              ))
            ) : (
              <>
                <CustomOrderCard onOpen={() => setIsCustomModalOpen(true)} />

                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
                {/* 1. Card goes inside the grid */}
              </>
            )}
          </div>
        </section>
      </main>

      {/* 2. Modal sits at page level so it covers the screen when opened */}
      <CustomOrderModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
      />

      <Footer />
    </div>
  );
}
