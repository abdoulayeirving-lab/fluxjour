import Image from "next/image";
import { cn } from "@/lib/format";

export type PaymentMethodBrandType = "wave" | "mobile_money" | "card";

export function PaymentMethodBrand({
  method,
  size = "default",
  className,
}: {
  method: PaymentMethodBrandType;
  size?: "compact" | "default";
  className?: string;
}) {
  const compact = size === "compact";

  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex items-center gap-1", className)}
    >
      {method === "wave" ? (
        <Image
          src="/payment-brands/wave.png"
          alt=""
          width={96}
          height={42}
          className={cn("w-auto object-contain", compact ? "h-5" : "h-6")}
        />
      ) : method === "mobile_money" ? (
        <>
          <Image
            src="/payment-brands/orange.svg"
            alt=""
            width={48}
            height={48}
            unoptimized
            className={cn("rounded-sm object-contain", compact ? "h-5 w-5" : "h-6 w-6")}
          />
          <Image
            src="/payment-brands/mtn-momo.png"
            alt=""
            width={48}
            height={48}
            className={cn("rounded-sm object-contain", compact ? "h-5 w-5" : "h-6 w-6")}
          />
          <span
            className={cn(
              "inline-flex items-center justify-center rounded-sm bg-slate-800 px-1",
              compact ? "h-5" : "h-6"
            )}
          >
            <Image
              src="/payment-brands/moov.png"
              alt=""
              width={96}
              height={55}
              className={cn("w-auto object-contain", compact ? "h-4" : "h-5")}
            />
          </span>
        </>
      ) : (
        <>
          <Image
            src="/payment-brands/visa.svg"
            alt=""
            width={45}
            height={40}
            unoptimized
            className={cn("w-auto object-contain", compact ? "h-5" : "h-6")}
          />
          <Image
            src="/payment-brands/mastercard.svg"
            alt=""
            width={45}
            height={40}
            unoptimized
            className={cn("w-auto object-contain", compact ? "h-5" : "h-6")}
          />
        </>
      )}
    </span>
  );
}
