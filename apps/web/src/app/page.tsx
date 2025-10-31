'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Zap, 
  Shield, 
  Globe, 
  TrendingUp, 
  Users, 
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Wallet,
  BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-bg-900 text-text-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-32 px-4 sm:px-6 lg:px-8">
        {/* Background gradient effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 via-transparent to-accent-500/10 pointer-events-none" />
        
        <div className="relative max-w-7xl mx-auto">
          <div className="text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-600/50 border border-primary-500/20 mb-8 animate-fade-in backdrop-blur-sm">
              <Sparkles className="w-4 h-4 text-primary-500" />
              <span className="text-sm text-text-80">Powering Everyday Transactions on Celo</span>
            </div>

            {/* Main Heading */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 animate-slide-up">
              <span className="text-gradient">Micropayments</span>
              <br />
              Made Simple
            </h1>

            {/* Subheading */}
            <p className="text-lg sm:text-xl md:text-2xl text-text-80 max-w-3xl mx-auto mb-12 leading-relaxed animate-slide-up" style={{ animationDelay: '0.1s' }}>
              Stream payments per-second to merchants and creators. 
              No fees, instant settlement, powered by Celo blockchain.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <Link href="/onboarding">
                <Button 
                  size="lg" 
                  className="w-full sm:w-auto px-8 py-6 text-base font-semibold bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 rounded-md transition-all duration-160 transform hover:scale-105 active:scale-[0.98]"
                >
                  Get Started
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              
              <Link href="/explore">
                <Button 
                  variant="outline" 
                  size="lg"
                  className="w-full sm:w-auto px-8 py-6 text-base font-semibold border-2 border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600 rounded-md transition-all duration-160 transform hover:scale-105 active:scale-[0.98]"
                >
                  Explore Products
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary-500 mb-2">1,247</div>
                <div className="text-sm text-text-80">Transactions Today</div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-success-500 mb-2">$2.8k</div>
                <div className="text-sm text-text-80">Total Volume</div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-accent-500 mb-2">156</div>
                <div className="text-sm text-text-80">Active Merchants</div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary-400 mb-2">0.001¢</div>
                <div className="text-sm text-text-80">Per Transaction</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-bg-800/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
              Why <span className="text-gradient">KoboFlow?</span>
            </h2>
            <p className="text-lg text-text-80 max-w-2xl mx-auto">
              Built for the future of payments in Africa and beyond
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <Card className="bg-surface-600 border-text-80/10 hover:border-primary-500/30 transition-all duration-160 hover:shadow-elevation-2 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 rounded-md bg-primary-500/10 flex items-center justify-center mb-6 group-hover:bg-primary-500/20 transition-colors duration-160">
                  <Zap className="w-6 h-6 text-primary-500" strokeWidth={2} />
                </div>
                <h3 className="text-xl font-semibold mb-3">Instant Payments</h3>
                <p className="text-text-80 leading-relaxed">
                  Stream payments per-second with zero latency. Merchants receive funds instantly without waiting.
                </p>
              </CardContent>
            </Card>

            {/* Feature 2 */}
            <Card className="bg-surface-600 border-text-80/10 hover:border-primary-500/30 transition-all duration-160 hover:shadow-elevation-2 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 rounded-md bg-success-500/10 flex items-center justify-center mb-6 group-hover:bg-success-500/20 transition-colors duration-160">
                  <Shield className="w-6 h-6 text-success-500" strokeWidth={2} />
                </div>
                <h3 className="text-xl font-semibold mb-3">Secure & Transparent</h3>
                <p className="text-text-80 leading-relaxed">
                  All transactions on-chain with cryptographic security. No intermediaries, full transparency.
                </p>
              </CardContent>
            </Card>

            {/* Feature 3 */}
            <Card className="bg-surface-600 border-text-80/10 hover:border-primary-500/30 transition-all duration-160 hover:shadow-elevation-2 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 rounded-md bg-accent-500/10 flex items-center justify-center mb-6 group-hover:bg-accent-500/20 transition-colors duration-160">
                  <Wallet className="w-6 h-6 text-accent-500" strokeWidth={2} />
                </div>
                <h3 className="text-xl font-semibold mb-3">Gasless Experience</h3>
                <p className="text-text-80 leading-relaxed">
                  No gas fees for users. Relayers handle blockchain complexity while you focus on your business.
                </p>
                </CardContent>
              </Card>

            {/* Feature 4 */}
            <Card className="bg-surface-600 border-text-80/10 hover:border-primary-500/30 transition-all duration-160 hover:shadow-elevation-2 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 rounded-md bg-primary-400/10 flex items-center justify-center mb-6 group-hover:bg-primary-400/20 transition-colors duration-160">
                  <Globe className="w-6 h-6 text-primary-400" strokeWidth={2} />
                </div>
                <h3 className="text-xl font-semibold mb-3">Mobile-First</h3>
                <p className="text-text-80 leading-relaxed">
                  Optimized for MiniPay and mobile wallets. Access millions of users across Africa instantly.
                </p>
                </CardContent>
              </Card>

            {/* Feature 5 */}
            <Card className="bg-surface-600 border-text-80/10 hover:border-primary-500/30 transition-all duration-160 hover:shadow-elevation-2 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 rounded-md bg-success-500/10 flex items-center justify-center mb-6 group-hover:bg-success-500/20 transition-colors duration-160">
                  <TrendingUp className="w-6 h-6 text-success-500" strokeWidth={2} />
                </div>
                <h3 className="text-xl font-semibold mb-3">Real-Time Analytics</h3>
                <p className="text-text-80 leading-relaxed">
                  Track your earnings live. See every transaction as it happens with detailed insights.
                </p>
                </CardContent>
              </Card>

            {/* Feature 6 */}
            <Card className="bg-surface-600 border-text-80/10 hover:border-primary-500/30 transition-all duration-160 hover:shadow-elevation-2 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 rounded-md bg-accent-500/10 flex items-center justify-center mb-6 group-hover:bg-accent-500/20 transition-colors duration-160">
                  <Users className="w-6 h-6 text-accent-500" strokeWidth={2} />
            </div>
                <h3 className="text-xl font-semibold mb-3">Community Driven</h3>
                <p className="text-text-80 leading-relaxed">
                  Join a growing network of merchants and creators. Built for everyone, by everyone.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
              How It <span className="text-gradient">Works</span>
            </h2>
            <p className="text-lg text-text-80 max-w-2xl mx-auto">
              Get started in three simple steps
            </p>
        </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {/* Step 1 */}
            <div className="relative text-center group">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-primary-400 flex items-center justify-center mx-auto mb-6 shadow-glow-primary group-hover:scale-110 transition-transform duration-160">
                <span className="text-2xl font-bold text-bg-900">1</span>
              </div>
              <h3 className="text-xl font-semibold mb-3">Connect Wallet</h3>
              <p className="text-text-80 leading-relaxed">
                Connect your MiniPay, Valora, or any Celo wallet. Quick and secure authentication.
              </p>
              {/* Connecting line for desktop */}
              <div className="hidden md:block absolute top-8 left-[60%] w-full h-0.5 bg-gradient-to-r from-primary-500/50 to-transparent" />
            </div>

            {/* Step 2 */}
            <div className="relative text-center group">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-primary-400 flex items-center justify-center mx-auto mb-6 shadow-glow-primary group-hover:scale-110 transition-transform duration-160">
                <span className="text-2xl font-bold text-bg-900">2</span>
              </div>
              <h3 className="text-xl font-semibold mb-3">Choose Your Role</h3>
              <p className="text-text-80 leading-relaxed">
                Sign up as a user to make payments or as a merchant to receive them.
              </p>
              {/* Connecting line for desktop */}
              <div className="hidden md:block absolute top-8 left-[60%] w-full h-0.5 bg-gradient-to-r from-primary-500/50 to-transparent" />
            </div>

            {/* Step 3 */}
            <div className="relative text-center group">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-primary-400 flex items-center justify-center mx-auto mb-6 shadow-glow-primary group-hover:scale-110 transition-transform duration-160">
                <span className="text-2xl font-bold text-bg-900">3</span>
              </div>
              <h3 className="text-xl font-semibold mb-3">Start Transacting</h3>
              <p className="text-text-80 leading-relaxed">
                Send or receive micropayments instantly. Stream payments per-second or one-off.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-bg-800/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
              Perfect For <span className="text-gradient">Everyone</span>
            </h2>
            <p className="text-lg text-text-80 max-w-2xl mx-auto">
              From creators to merchants, KoboFlow powers all kinds of transactions
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Use Case 1 */}
            <Card className="bg-surface-600 border-text-80/10 overflow-hidden hover:border-primary-500/30 transition-all duration-160">
              <CardContent className="p-8">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-md bg-primary-500/10 flex items-center justify-center flex-shrink-0">
                    <BarChart3 className="w-6 h-6 text-primary-500" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-3">For Merchants</h3>
                    <ul className="space-y-2">
                      <li className="flex items-start gap-2 text-text-80">
                        <CheckCircle2 className="w-5 h-5 text-success-500 flex-shrink-0 mt-0.5" />
                        <span>Sell digital goods and services</span>
                      </li>
                      <li className="flex items-start gap-2 text-text-80">
                        <CheckCircle2 className="w-5 h-5 text-success-500 flex-shrink-0 mt-0.5" />
                        <span>Charge per-second for time-based services</span>
                      </li>
                      <li className="flex items-start gap-2 text-text-80">
                        <CheckCircle2 className="w-5 h-5 text-success-500 flex-shrink-0 mt-0.5" />
                        <span>Instant settlement with zero fees</span>
                      </li>
                      <li className="flex items-start gap-2 text-text-80">
                        <CheckCircle2 className="w-5 h-5 text-success-500 flex-shrink-0 mt-0.5" />
                        <span>Real-time earnings dashboard</span>
                      </li>
                    </ul>
                  </div>
              </div>
              </CardContent>
            </Card>

            {/* Use Case 2 */}
            <Card className="bg-surface-600 border-text-80/10 overflow-hidden hover:border-primary-500/30 transition-all duration-160">
              <CardContent className="p-8">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-md bg-accent-500/10 flex items-center justify-center flex-shrink-0">
                    <Users className="w-6 h-6 text-accent-500" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-3">For Customers</h3>
                    <ul className="space-y-2">
                      <li className="flex items-start gap-2 text-text-80">
                        <CheckCircle2 className="w-5 h-5 text-success-500 flex-shrink-0 mt-0.5" />
                        <span>Pay only for what you use</span>
                      </li>
                      <li className="flex items-start gap-2 text-text-80">
                        <CheckCircle2 className="w-5 h-5 text-success-500 flex-shrink-0 mt-0.5" />
                        <span>No subscription or upfront costs</span>
                      </li>
                      <li className="flex items-start gap-2 text-text-80">
                        <CheckCircle2 className="w-5 h-5 text-success-500 flex-shrink-0 mt-0.5" />
                        <span>Transparent pricing and receipts</span>
                      </li>
                      <li className="flex items-start gap-2 text-text-80">
                        <CheckCircle2 className="w-5 h-5 text-success-500 flex-shrink-0 mt-0.5" />
                        <span>Access thousands of services</span>
                      </li>
                    </ul>
              </div>
              </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="relative p-12 rounded-lg bg-gradient-to-br from-primary-500/10 to-accent-500/10 border border-primary-500/20 overflow-hidden">
            {/* Animated background effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-primary-500/5 to-accent-500/5 animate-pulse-glow" />
            
            <div className="relative z-10">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6">
                Ready to Start <span className="text-gradient">Streaming?</span>
              </h2>
              <p className="text-lg text-text-80 mb-8 max-w-2xl mx-auto">
                Join thousands of merchants and customers revolutionizing payments in Africa
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/onboarding">
                  <Button 
                    size="lg" 
                    className="w-full sm:w-auto px-8 py-6 text-base font-semibold bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 rounded-md transition-all duration-160 transform hover:scale-105 active:scale-[0.98]"
                  >
                    Get Started Free
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
                <Link href="/learn-more">
                  <Button 
                    variant="outline" 
                    size="lg"
                    className="w-full sm:w-auto px-8 py-6 text-base font-semibold border-2 border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600 rounded-md transition-all duration-160 transform hover:scale-105 active:scale-[0.98]"
                  >
                    Learn More
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-surface-600 py-12 px-4 sm:px-6 lg:px-8 bg-bg-800/30">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Brand */}
            <div className="col-span-1">
              <h3 className="text-2xl font-bold text-gradient mb-2">KoboFlow</h3>
              <p className="text-sm text-text-80">
                Powering everyday transactions on Celo
              </p>
            </div>

            {/* Links */}
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-text-80">
                <li><Link href="/features" className="hover:text-primary-500 transition-colors">Features</Link></li>
                <li><Link href="/pricing" className="hover:text-primary-500 transition-colors">Pricing</Link></li>
                <li><Link href="/merchants" className="hover:text-primary-500 transition-colors">For Merchants</Link></li>
                <li><Link href="/customers" className="hover:text-primary-500 transition-colors">For Customers</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-text-80">
                <li><Link href="/docs" className="hover:text-primary-500 transition-colors">Documentation</Link></li>
                <li><Link href="/api" className="hover:text-primary-500 transition-colors">API</Link></li>
                <li><Link href="/support" className="hover:text-primary-500 transition-colors">Support</Link></li>
                <li><Link href="/blog" className="hover:text-primary-500 transition-colors">Blog</Link></li>
              </ul>
            </div>

          <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-text-80">
                <li><Link href="/about" className="hover:text-primary-500 transition-colors">About</Link></li>
                <li><Link href="/careers" className="hover:text-primary-500 transition-colors">Careers</Link></li>
                <li><Link href="/contact" className="hover:text-primary-500 transition-colors">Contact</Link></li>
                <li><Link href="/privacy" className="hover:text-primary-500 transition-colors">Privacy</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-surface-600 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-sm text-text-80">
              © 2025 KoboFlow. All rights reserved.
            </p>
            <div className="flex items-center gap-4 text-sm text-text-80">
              <Link href="/terms" className="hover:text-primary-500 transition-colors">Terms</Link>
              <Link href="/privacy" className="hover:text-primary-500 transition-colors">Privacy</Link>
              <Link href="/cookies" className="hover:text-primary-500 transition-colors">Cookies</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
