'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  User,
  Bell,
  Shield,
  Palette,
  Wallet,
  Save,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Moon,
  Sun,
  Globe,
  Lock,
  Mail,
  Phone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useWallet } from '@/hooks/useWallet';
import { useProfile } from '@/contexts/ProfileContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';

type SettingsSection = 'profile' | 'notifications' | 'privacy' | 'security' | 'appearance' | 'wallet';

interface NotificationSettings {
  transactionAlerts: boolean;
  productUpdates: boolean;
  marketingEmails: boolean;
  pushNotifications: boolean;
}

interface PrivacySettings {
  profileVisibility: 'public' | 'private' | 'merchants-only';
  showTransactionHistory: boolean;
  allowDataCollection: boolean;
}

interface AppearanceSettings {
  theme: 'light' | 'dark' | 'system';
  language: string;
  currency: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const { address, shortAddress } = useWallet();
  const { profile, updateProfile } = useProfile();

  const [activeSection, setActiveSection] = useState<SettingsSection>('profile');
  const [isLoading, setIsLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Settings state
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    transactionAlerts: true,
    productUpdates: true,
    marketingEmails: false,
    pushNotifications: true,
  });

  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>({
    profileVisibility: 'public',
    showTransactionHistory: true,
    allowDataCollection: true,
  });

  const [appearanceSettings, setAppearanceSettings] = useState<AppearanceSettings>({
    theme: 'dark',
    language: 'en',
    currency: 'USD',
  });

  const [profileData, setProfileData] = useState({
    displayName: profile?.displayName || '',
    username: profile?.username || '',
    serviceType: profile?.serviceType || '',
  });

  // Load settings from localStorage
  useEffect(() => {
    const loadSettings = () => {
      try {
        const savedNotifications = localStorage.getItem('koboflow_notification_settings');
        if (savedNotifications) {
          setNotificationSettings(JSON.parse(savedNotifications));
        }

        const savedPrivacy = localStorage.getItem('koboflow_privacy_settings');
        if (savedPrivacy) {
          setPrivacySettings(JSON.parse(savedPrivacy));
        }

        const savedAppearance = localStorage.getItem('koboflow_appearance_settings');
        if (savedAppearance) {
          setAppearanceSettings(JSON.parse(savedAppearance));
        }
      } catch (error) {
        console.warn('Failed to load settings from localStorage:', error);
      }
    };

    loadSettings();
  }, []);

  // Save settings
  const handleSaveSettings = async () => {
    setIsLoading(true);
    try {
      // Save to localStorage
      localStorage.setItem('koboflow_notification_settings', JSON.stringify(notificationSettings));
      localStorage.setItem('koboflow_privacy_settings', JSON.stringify(privacySettings));
      localStorage.setItem('koboflow_appearance_settings', JSON.stringify(appearanceSettings));

      // Update profile if needed
      if (profileData.displayName !== profile?.displayName ||
          profileData.username !== profile?.username ||
          profileData.serviceType !== profile?.serviceType) {
        await updateProfile({
          displayName: profileData.displayName,
          username: profileData.username,
          serviceType: profileData.serviceType,
        });
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const sections = [
    { id: 'profile' as SettingsSection, label: 'Profile', icon: User },
    { id: 'notifications' as SettingsSection, label: 'Notifications', icon: Bell },
    { id: 'privacy' as SettingsSection, label: 'Privacy', icon: Shield },
    { id: 'security' as SettingsSection, label: 'Security', icon: Lock },
    { id: 'appearance' as SettingsSection, label: 'Appearance', icon: Palette },
    { id: 'wallet' as SettingsSection, label: 'Wallet', icon: Wallet },
  ];

  const renderProfileSection = () => (
    <div className="space-y-6">
      <div>
        <label className="text-sm font-medium mb-2 block">Wallet Address</label>
        <div className="flex items-center gap-2 p-3 rounded-md bg-bg-800 border border-text-80/10">
          <Wallet className="w-4 h-4 text-text-60" />
          <span className="font-mono text-sm">{shortAddress || address}</span>
          <span className="text-xs text-text-60 bg-primary-500/10 text-primary-400 px-2 py-1 rounded">
            Connected
          </span>
        </div>
      </div>

      <div>
        <label className="text-sm font-medium mb-2 block">Display Name</label>
        <input
          type="text"
          value={profileData.displayName}
          onChange={(e) => setProfileData(prev => ({ ...prev, displayName: e.target.value }))}
          placeholder="Enter your display name"
          className="w-full px-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
        />
      </div>

      <div>
        <label className="text-sm font-medium mb-2 block">Username</label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-60" />
          <input
            type="text"
            value={profileData.username}
            onChange={(e) => setProfileData(prev => ({ ...prev, username: e.target.value }))}
            placeholder="your-username"
            className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
          />
        </div>
      </div>

      {profile?.role === 'merchant' && (
        <div>
          <label className="text-sm font-medium mb-2 block">Service Type</label>
          <select
            value={profileData.serviceType}
            onChange={(e) => setProfileData(prev => ({ ...prev, serviceType: e.target.value }))}
            className="w-full px-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 focus:border-primary-400 focus:outline-none"
          >
            <option value="">Select service type</option>
            <option value="consultation">Consultation</option>
            <option value="freelance">Freelance Services</option>
            <option value="digital-products">Digital Products</option>
            <option value="tutoring">Tutoring</option>
            <option value="other">Other</option>
          </select>
        </div>
      )}

      <div>
        <label className="text-sm font-medium mb-2 block">Account Type</label>
        <div className="flex items-center gap-2 p-3 rounded-md bg-bg-800 border border-text-80/10">
          <span className={`text-xs px-2 py-1 rounded ${
            profile?.role === 'merchant'
              ? 'bg-primary-500/10 text-primary-500'
              : 'bg-accent-500/10 text-accent-500'
          }`}>
            {profile?.role === 'merchant' ? 'Merchant' : 'User'}
          </span>
          <span className="text-sm text-text-80">
            {profile?.role === 'merchant'
              ? 'You can create and sell products/services'
              : 'You can purchase products and services'
            }
          </span>
        </div>
      </div>
    </div>
  );

  const renderNotificationsSection = () => (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 rounded-md bg-bg-800 border border-text-80/10">
          <div>
            <h4 className="font-medium">Transaction Alerts</h4>
            <p className="text-sm text-text-80">Get notified when you send or receive payments</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={notificationSettings.transactionAlerts}
              onChange={(e) => setNotificationSettings(prev => ({ ...prev, transactionAlerts: e.target.checked }))}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-text-80/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
          </label>
        </div>

        <div className="flex items-center justify-between p-4 rounded-md bg-bg-800 border border-text-80/10">
          <div>
            <h4 className="font-medium">Product Updates</h4>
            <p className="text-sm text-text-80">Notifications about your products and services</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={notificationSettings.productUpdates}
              onChange={(e) => setNotificationSettings(prev => ({ ...prev, productUpdates: e.target.checked }))}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-text-80/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
          </label>
        </div>

        <div className="flex items-center justify-between p-4 rounded-md bg-bg-800 border border-text-80/10">
          <div>
            <h4 className="font-medium">Marketing Emails</h4>
            <p className="text-sm text-text-80">Receive updates about new features and promotions</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={notificationSettings.marketingEmails}
              onChange={(e) => setNotificationSettings(prev => ({ ...prev, marketingEmails: e.target.checked }))}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-text-80/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
          </label>
        </div>

        <div className="flex items-center justify-between p-4 rounded-md bg-bg-800 border border-text-80/10">
          <div>
            <h4 className="font-medium">Push Notifications</h4>
            <p className="text-sm text-text-80">Browser notifications for important updates</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={notificationSettings.pushNotifications}
              onChange={(e) => setNotificationSettings(prev => ({ ...prev, pushNotifications: e.target.checked }))}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-text-80/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
          </label>
        </div>
      </div>
    </div>
  );

  const renderPrivacySection = () => (
    <div className="space-y-6">
      <div>
        <label className="text-sm font-medium mb-4 block">Profile Visibility</label>
        <div className="space-y-2">
          {[
            { value: 'public', label: 'Public', desc: 'Anyone can see your profile and transaction history' },
            { value: 'merchants-only', label: 'Merchants Only', desc: 'Only other merchants can see your profile' },
            { value: 'private', label: 'Private', desc: 'Your profile is hidden from other users' },
          ].map((option) => (
            <label key={option.value} className="flex items-start gap-3 p-3 rounded-md bg-bg-800 border border-text-80/10 cursor-pointer hover:border-primary-500/50">
              <input
                type="radio"
                name="profileVisibility"
                value={option.value}
                checked={privacySettings.profileVisibility === option.value}
                onChange={(e) => setPrivacySettings(prev => ({ ...prev, profileVisibility: e.target.value as any }))}
                className="mt-1"
              />
              <div>
                <h4 className="font-medium">{option.label}</h4>
                <p className="text-sm text-text-80">{option.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between p-4 rounded-md bg-bg-800 border border-text-80/10">
        <div>
          <h4 className="font-medium">Show Transaction History</h4>
          <p className="text-sm text-text-80">Allow others to see your public transaction history</p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={privacySettings.showTransactionHistory}
            onChange={(e) => setPrivacySettings(prev => ({ ...prev, showTransactionHistory: e.target.checked }))}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-text-80/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
        </label>
      </div>

      <div className="flex items-center justify-between p-4 rounded-md bg-bg-800 border border-text-80/10">
        <div>
          <h4 className="font-medium">Data Collection</h4>
          <p className="text-sm text-text-80">Allow anonymous usage data collection to improve the platform</p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={privacySettings.allowDataCollection}
            onChange={(e) => setPrivacySettings(prev => ({ ...prev, allowDataCollection: e.target.checked }))}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-text-80/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
        </label>
      </div>
    </div>
  );

  const renderSecuritySection = () => (
    <div className="space-y-6">
      <Card className="bg-bg-800 border-text-80/10">
        <CardHeader>
          <CardTitle className="text-lg">Connected Wallet</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-md bg-bg-900 border border-text-80/10">
            <div className="flex items-center gap-3">
              <Wallet className="w-5 h-5 text-primary-500" />
              <div>
                <p className="font-medium">Primary Wallet</p>
                <p className="text-sm text-text-60 font-mono">{shortAddress || address}</p>
              </div>
            </div>
            <span className="text-xs bg-success-500/10 text-success-500 px-2 py-1 rounded">
              Connected
            </span>
          </div>
          <p className="text-sm text-text-80">
            Your wallet is your secure gateway to KoboFlow. All transactions are signed by you and stored on the blockchain.
          </p>
        </CardContent>
      </Card>

      <Card className="bg-bg-800 border-text-80/10">
        <CardHeader>
          <CardTitle className="text-lg">Security Tips</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-success-500 mt-0.5" />
            <div>
              <h4 className="font-medium">Private Keys</h4>
              <p className="text-sm text-text-80">Never share your private keys or seed phrases with anyone.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-primary-500 mt-0.5" />
            <div>
              <h4 className="font-medium">Transaction Signing</h4>
              <p className="text-sm text-text-80">Always review transaction details before signing.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-warning-500 mt-0.5" />
            <div>
              <h4 className="font-medium">Phishing Protection</h4>
              <p className="text-sm text-text-80">Only connect to official KoboFlow domains.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderAppearanceSection = () => (
    <div className="space-y-6">
      <div>
        <label className="text-sm font-medium mb-4 block">Theme</label>
        <div className="grid grid-cols-3 gap-3">
          {[
            { value: 'light', label: 'Light', icon: Sun },
            { value: 'dark', label: 'Dark', icon: Moon },
            { value: 'system', label: 'System', icon: Palette },
          ].map((theme) => (
            <button
              key={theme.value}
              onClick={() => setAppearanceSettings(prev => ({ ...prev, theme: theme.value as any }))}
              className={`p-4 rounded-lg border-2 transition-all ${
                appearanceSettings.theme === theme.value
                  ? 'border-primary-500 bg-primary-500/10'
                  : 'border-text-80/10 bg-bg-800 hover:border-primary-500/50'
              }`}
            >
              <theme.icon className="w-6 h-6 mx-auto mb-2" />
              <p className="text-sm font-medium">{theme.label}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-sm font-medium mb-2 block">Language</label>
        <select
          value={appearanceSettings.language}
          onChange={(e) => setAppearanceSettings(prev => ({ ...prev, language: e.target.value }))}
          className="w-full px-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 focus:border-primary-400 focus:outline-none"
        >
          <option value="en">English</option>
          <option value="es">Español</option>
          <option value="fr">Français</option>
          <option value="de">Deutsch</option>
          <option value="zh">中文</option>
        </select>
      </div>

      <div>
        <label className="text-sm font-medium mb-2 block">Currency</label>
        <select
          value={appearanceSettings.currency}
          onChange={(e) => setAppearanceSettings(prev => ({ ...prev, currency: e.target.value }))}
          className="w-full px-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 focus:border-primary-400 focus:outline-none"
        >
          <option value="USD">USD ($)</option>
          <option value="EUR">EUR (€)</option>
          <option value="GBP">GBP (£)</option>
          <option value="JPY">JPY (¥)</option>
          <option value="cUSD">cUSD (Celo Dollar)</option>
        </select>
      </div>
    </div>
  );

  const renderWalletSection = () => (
    <div className="space-y-6">
      <Card className="bg-bg-800 border-text-80/10">
        <CardHeader>
          <CardTitle className="text-lg">Connected Wallets</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-md bg-bg-900 border border-text-80/10">
            <div className="flex items-center gap-3">
              <Wallet className="w-6 h-6 text-primary-500" />
              <div>
                <p className="font-medium">MetaMask</p>
                <p className="text-sm text-text-60 font-mono">{shortAddress || address}</p>
              </div>
            </div>
            <span className="text-xs bg-success-500/10 text-success-500 px-2 py-1 rounded">
              Active
            </span>
          </div>

          <div className="text-center py-6">
            <Wallet className="w-12 h-12 text-text-60 mx-auto mb-3" />
            <h3 className="text-lg font-semibold mb-2">Connect More Wallets</h3>
            <p className="text-text-80 mb-4">Support for additional wallets coming soon</p>
            <Button variant="outline" disabled>
              Connect Wallet
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-bg-800 border-text-80/10">
        <CardHeader>
          <CardTitle className="text-lg">Network Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between">
            <span className="text-text-80">Network</span>
            <span className="font-medium">Celo Sepolia</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-80">Chain ID</span>
            <span className="font-mono text-sm">11142220</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-80">RPC URL</span>
            <span className="font-mono text-sm">alfajores-forno.celo-testnet.org</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-bg-900 text-text-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <Link href="/dashboard/user">
              <Button
                variant="outline"
                size="sm"
                className="mb-4 border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-3xl sm:text-4xl font-bold mb-2">
              Account <span className="text-gradient">Settings</span>
            </h1>
            <p className="text-text-80">Manage your account preferences and security</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-1">
              <Card className="bg-surface-600 border-text-80/10">
                <CardContent className="p-4">
                  <nav className="space-y-2">
                    {sections.map((section) => {
                      const Icon = section.icon;
                      return (
                        <button
                          key={section.id}
                          onClick={() => setActiveSection(section.id)}
                          className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-all ${
                            activeSection === section.id
                              ? 'bg-primary-500/10 text-primary-500 border border-primary-500/20'
                              : 'text-text-100 hover:bg-bg-800'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="text-sm font-medium">{section.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              <Card className="bg-surface-600 border-text-80/10">
                <CardHeader className="border-b border-text-80/10">
                  <CardTitle className="text-xl font-semibold capitalize">
                    {sections.find(s => s.id === activeSection)?.label}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  {activeSection === 'profile' && renderProfileSection()}
                  {activeSection === 'notifications' && renderNotificationsSection()}
                  {activeSection === 'privacy' && renderPrivacySection()}
                  {activeSection === 'security' && renderSecuritySection()}
                  {activeSection === 'appearance' && renderAppearanceSection()}
                  {activeSection === 'wallet' && renderWalletSection()}

                  {/* Save Button */}
                  <div className="mt-8 pt-6 border-t border-text-80/10">
                    <div className="flex items-center justify-between">
                      <div>
                        {saveSuccess && (
                          <div className="flex items-center gap-2 text-success-500">
                            <CheckCircle2 className="w-4 h-4" />
                            <span className="text-sm">Settings saved successfully!</span>
                          </div>
                        )}
                      </div>
                      <Button
                        onClick={handleSaveSettings}
                        disabled={isLoading}
                        className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                      >
                        <Save className="mr-2 h-4 w-4" />
                        {isLoading ? 'Saving...' : 'Save Changes'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
