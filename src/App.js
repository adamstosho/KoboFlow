import React from 'react';
import './styles/globals.css';
import { Button } from './components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from './components/ui/Card';
import { LiveSessionCounter } from './components/ui/LiveSessionCounter';
import { Modal } from './components/ui/Modal';
import { Toast, ToastContainer } from './components/ui/Toast';

function App() {
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [toasts, setToasts] = React.useState([]);
  const [isSessionActive, setIsSessionActive] = React.useState(false);

  const addToast = (toast) => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { ...toast, id }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  const handleSessionStart = () => {
    setIsSessionActive(true);
    addToast({
      type: 'success',
      title: 'Session Started',
      message: 'Your micro-payment session is now active',
    });
  };

  const handleSessionStop = () => {
    setIsSessionActive(false);
    addToast({
      type: 'info',
      title: 'Session Stopped',
      message: 'Your micro-payment session has ended',
    });
  };

  return (
    <div className="min-h-screen bg-bg-900 text-text-100">
      {/* Header */}
      <header className="border-b border-surface-600 bg-surface-600/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="text-2xl font-bold text-gradient">
                KoboFlow
              </div>
              <div className="text-sm text-text-80">
                Powering Everyday Transactions on Celo
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="secondary" size="sm">
                Connect Wallet
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Live Session Counter */}
          <div>
            <h2 className="text-2xl font-bold mb-6">Live Session</h2>
            <LiveSessionCounter
              isActive={isSessionActive}
              onStart={handleSessionStart}
              onStop={handleSessionStop}
              ratePerSecond={0.032}
            />
          </div>

          {/* Quick Actions */}
          <div>
            <h2 className="text-2xl font-bold mb-6">Quick Actions</h2>
            <div className="space-y-4">
              <Card variant="interactive" className="p-6">
                <CardHeader>
                  <CardTitle>Send Payment</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-text-80 mb-4">
                    Send micro-payments to merchants or individuals instantly
                  </p>
                  <Button onClick={() => setIsModalOpen(true)}>
                    Send Money
                  </Button>
                </CardContent>
              </Card>

              <Card variant="interactive" className="p-6">
                <CardHeader>
                  <CardTitle>Merchant Dashboard</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-text-80 mb-4">
                    Manage your store, view earnings, and create listings
                  </p>
                  <Button variant="secondary">
                    Open Dashboard
                  </Button>
                </CardContent>
              </Card>

              <Card variant="interactive" className="p-6">
                <CardHeader>
                  <CardTitle>Transaction History</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-text-80 mb-4">
                    View all your micro-transactions and receipts
                  </p>
                  <Button variant="outline">
                    View History
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold mb-6">Live Stats</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 text-center">
              <div className="text-3xl font-bold text-primary-500 mb-2">
                1,247
              </div>
              <div className="text-text-80">
                Transactions Today
              </div>
            </Card>
            <Card className="p-6 text-center">
              <div className="text-3xl font-bold text-success-500 mb-2">
                ¢2,847.32
              </div>
              <div className="text-text-80">
                Total Volume
              </div>
            </Card>
            <Card className="p-6 text-center">
              <div className="text-3xl font-bold text-accent-500 mb-2">
                156
              </div>
              <div className="text-text-80">
                Active Merchants
              </div>
            </Card>
          </div>
        </div>
      </main>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Send Payment"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-80 mb-2">
              Recipient Address
            </label>
            <input
              type="text"
              placeholder="0x..."
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-80 mb-2">
              Amount (cUSD)
            </label>
            <input
              type="number"
              placeholder="0.00"
              step="0.001"
              className="input-field w-full"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={() => {
              setIsModalOpen(false);
              addToast({
                type: 'success',
                title: 'Payment Sent',
                message: 'Your payment has been processed successfully',
                txHash: '0x1234567890abcdef1234567890abcdef12345678',
                showCopyButton: true,
                showExplorerButton: true,
              });
            }}>
              Send Payment
            </Button>
          </div>
        </div>
      </Modal>

      {/* Toast Container */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}

export default App;

