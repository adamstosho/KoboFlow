"use client";

import { useAccount, useBalance } from "wagmi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getContractAddresses } from "@/lib/contracts";

function BalanceDisplay({ address, token, symbol, chainId }: { address: `0x${string}`, token?: `0x${string}`, symbol: string, chainId: number }) {
  const { data, isLoading } = useBalance({
    address,
    token,
    chainId,
  });

  return (
    <div className="flex justify-between items-center">
      <span className="text-muted-foreground">{symbol}</span>
      <span className="font-medium">
        {isLoading ? "Loading..." : `${parseFloat(data?.formatted || '0').toFixed(4)}`}
      </span>
    </div>
  );
}

export function UserBalance() {
  const { address, isConnected, chain } = useAccount();

  if (!isConnected || !address) {
    return null;
  }

  const chainId = chain?.id || 11142220;
  const contracts = getContractAddresses(chainId);

  return (
    <Card className="w-full max-w-md mx-auto mb-8">
      <CardHeader>
        <CardTitle className="text-lg font-medium">Connected Wallet</CardTitle>
        <p className="text-sm text-muted-foreground truncate pt-1">{address}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2 pt-2 border-t">
          <BalanceDisplay address={address} symbol="CELO" chainId={chainId} />
          <BalanceDisplay address={address} token={contracts.cUSD} symbol="cUSD" chainId={chainId} />
        </div>
      </CardContent>
    </Card>
  );
}
