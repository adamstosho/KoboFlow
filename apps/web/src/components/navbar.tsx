"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Menu, ExternalLink, Wallet, LogOut, User } from "lucide-react"
import { useWallet } from "@/hooks/useWallet"
import { useProfile } from "@/contexts/ProfileContext"
import { useState, useEffect } from "react"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet"

const navLinks = [
  { name: "Home", href: "/" },
  { name: "Explore", href: "/explore" },
  { name: "Dashboard", href: "/dashboard/user" },
  { name: "Docs", href: "https://docs.celo.org", external: true },
]

export function Navbar() {
  const pathname = usePathname()
  const { isConnected, shortAddress, disconnect, cUSDBalance } = useWallet()
  const { hasProfile, profile } = useProfile()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const dashboardPath = profile?.role === 'merchant' ? '/dashboard/merchant' : '/dashboard/user'
  const showConnected = mounted && isConnected
  const homeHref = showConnected && hasProfile ? dashboardPath : '/'

  return (
    <header className="sticky top-0 z-50 w-full border-b border-surface-600 bg-bg-900/80 backdrop-blur-md supports-[backdrop-filter]:bg-bg-900/60">
      <div className="container flex h-16 max-w-screen-2xl items-center justify-between px-4 md:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          {/* Mobile menu button */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 bg-surface-600 border-text-80/10">
              <div className="flex items-center gap-3 mb-8">
                <Image 
                  src="/logo.svg" 
                  alt="KoboFlow Logo" 
                  width={36} 
                  height={36}
                  className="flex-shrink-0"
                />
                <span className="font-bold text-xl text-gradient">
                  KoboFlow
                </span>
              </div>
              <nav className="flex flex-col gap-4">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href === '/' ? homeHref : link.href}
                    target={link.external ? "_blank" : undefined}
                    rel={link.external ? "noopener noreferrer" : undefined}
                    className={`flex items-center gap-2 text-base font-medium transition-colors hover:text-primary-500 ${
                      pathname === link.href ? "text-text-100" : "text-text-80"
                    }`}
                  >
                    {link.name}
                    {link.external && <ExternalLink className="h-4 w-4" />}
                  </Link>
                ))}
                <div className="mt-6 pt-6 border-t border-text-80/10">
                  {showConnected ? (
                    <div className="space-y-3">
                      <div className="p-3 rounded-lg bg-primary-500/10 border border-primary-500/20">
                        <p className="text-xs text-text-80 mb-1">Connected</p>
                        <p className="font-semibold text-primary-500">{shortAddress}</p>
                        <p className="text-sm text-text-80 mt-1">{cUSDBalance} cUSD</p>
                      </div>
                      <Link href="/dashboard/user" className="block">
                        <Button className="w-full bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold">
                          <User className="mr-2 h-4 w-4" />
                          Dashboard
                        </Button>
                      </Link>
                      <Button
                        onClick={() => disconnect()}
                        variant="outline"
                        className="w-full border-danger-500/50 text-danger-500 hover:bg-danger-500/10"
                      >
                        <LogOut className="mr-2 h-4 w-4" />
                        Disconnect
                      </Button>
                    </div>
                  ) : (
                    <Link href="/onboarding">
                      <Button className="w-full bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold">
                        <Wallet className="mr-2 h-4 w-4" />
                        Connect Wallet
                      </Button>
                    </Link>
                  )}
                </div>
              </nav>
            </SheetContent>
          </Sheet>

          {/* Logo */}
          <Link href={homeHref} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <Image 
              src="/logo.svg" 
              alt="KoboFlow Logo" 
              width={40} 
              height={40}
              className="flex-shrink-0"
              priority
            />
            <span className="font-bold text-xl text-gradient">
              KoboFlow
            </span>
          </Link>
        </div>
        
        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href === '/' ? homeHref : link.href}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noopener noreferrer" : undefined}
              className={`flex items-center gap-1.5 text-sm font-medium transition-colors hover:text-primary-500 ${
                pathname === link.href
                  ? "text-text-100"
                  : "text-text-80"
              }`}
            >
              {link.name}
              {link.external && <ExternalLink className="h-4 w-4" />}
            </Link>
          ))}
          
          <div className="flex items-center gap-3">
            {showConnected ? (
              <div className="flex items-center gap-2">
                <Link href="/dashboard/user">
                  <Button 
                    variant="outline" 
                    className="border-primary-500/50 hover:bg-primary-500/10 hover:border-primary-500"
                  >
                    <User className="mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">{shortAddress}</span>
                    <span className="sm:hidden">{cUSDBalance} cUSD</span>
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => disconnect()}
                  className="border-text-80/20 hover:border-danger-500/50 hover:bg-danger-500/10"
                  title="Disconnect"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Link href="/onboarding">
                <Button className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold transition-all duration-160 transform hover:scale-105 active:scale-[0.98]">
                  <Wallet className="mr-2 h-4 w-4" />
                  Connect Wallet
                </Button>
              </Link>
            )}
          </div>
        </nav>
      </div>
    </header>
  )
}
