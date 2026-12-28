'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCartStore } from '@/store/cartStore';
import { signOut, useSession } from 'next-auth/react';

export function Navbar() {
    const { data: session, status } = useSession();
    const cartItems = useCartStore((state) => state.items.length);
    const pathname = usePathname();
    const [menuOpen, setMenuOpen] = useState(false);
    const [menuPath, setMenuPath] = useState(pathname);

    // Refermer le menu mobile à chaque changement de page
    if (menuPath !== pathname) {
        setMenuPath(pathname);
        setMenuOpen(false);
    }

    const isAuthenticated = status === 'authenticated' && Boolean(session?.user);

    const cartLink = (
        <Link
            href="/cart"
            className="relative hover:text-blue-600 font-bold text-lg whitespace-nowrap"
        >
            🛒<span className="hidden sm:inline"> Panier</span>
            {cartItems > 0 && (
                <span className="absolute -top-2 -right-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                    {cartItems}
                </span>
            )}
        </Link>
    );

    return (
        <nav className="bg-white shadow relative z-20">
            <div className="max-w-7xl mx-auto px-4 py-3 md:py-4 flex justify-between items-center gap-4">
                {/* Logo */}
                <Link href="/" className="text-xl sm:text-2xl font-bold text-blue-600 whitespace-nowrap">
                    🍽️ eatinCotonou
                </Link>

                {/* Menu écrans moyens et grands */}
                <div className="hidden md:flex gap-4 lg:gap-6 items-center">
                    <Link href="/restaurants" className="hover:text-blue-600 font-bold">
                        Restaurants
                    </Link>

                    {cartLink}

                    {isAuthenticated ? (
                        <div className="flex gap-4 items-center">
                            <Link
                                href="/orders"
                                className="hover:text-blue-600 font-bold whitespace-nowrap"
                            >
                                Mes commandes
                            </Link>
                            <span className="hidden lg:inline text-sm text-gray-600 max-w-[12rem] truncate">
                                Bienvenue, {session?.user?.name}
                            </span>
                            <button
                                onClick={() => signOut()}
                                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
                            >
                                Logout
                            </button>
                        </div>
                    ) : (
                        <Link
                            href="/login"
                            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
                        >
                            Login
                        </Link>
                    )}
                </div>

                {/* Petits écrans : panier toujours visible + bouton menu */}
                <div className="flex md:hidden items-center gap-5">
                    {cartLink}
                    <button
                        type="button"
                        onClick={() => setMenuOpen((open) => !open)}
                        aria-expanded={menuOpen}
                        aria-controls="mobile-menu"
                        aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                        className="p-2 -mr-2 rounded hover:bg-gray-100 text-2xl leading-none"
                    >
                        {menuOpen ? '✕' : '☰'}
                    </button>
                </div>
            </div>

            {/* Menu déroulant petits écrans */}
            {menuOpen && (
                <div id="mobile-menu" className="md:hidden border-t bg-white">
                    <div className="max-w-7xl mx-auto px-4 py-2 flex flex-col">
                        <Link href="/restaurants" className="py-3 font-bold hover:text-blue-600">
                            Restaurants
                        </Link>
                        {isAuthenticated ? (
                            <>
                                <Link href="/orders" className="py-3 font-bold hover:text-blue-600">
                                    Mes commandes
                                </Link>
                                <p className="py-3 text-sm text-gray-600 truncate border-t">
                                    Bienvenue, {session?.user?.name}
                                </p>
                                <button
                                    onClick={() => signOut()}
                                    className="my-2 bg-red-500 text-white px-4 py-3 rounded hover:bg-red-600 font-bold"
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            <Link
                                href="/login"
                                className="my-2 bg-blue-500 text-white px-4 py-3 rounded hover:bg-blue-600 text-center font-bold"
                            >
                                Login
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
}
