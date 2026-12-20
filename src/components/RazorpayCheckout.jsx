import { useState } from "react";
import axios from "../utils/axiosInstance";

const RazorpayCheckout = ({
  amount,
  campaignId,
  message,
  tierId,
  disabled,
  onSuccess,
  onError,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);

  const loadRazorpay = (src) => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayment = async () => {
    if (isProcessing || disabled) return;
    setIsProcessing(true);
    onError?.("");

    try {
      const sdkLoaded = await loadRazorpay(
        "https://checkout.razorpay.com/v1/checkout.js"
      );
      if (!sdkLoaded) {
        onError?.("Razorpay checkout SDK failed to load. Check your connection.");
        setIsProcessing(false);
        return;
      }

      const orderRes = await axios.post("/create-order", {
        amount,
        campaignId,
        message,
        ...(tierId ? { tierId } : {}),
      });
      const { orderId, currency, keyId } = orderRes.data;

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || keyId,
        amount: Math.round(amount * 100),
        currency,
        name: "Fundora",
        description: "Support this campaign",
        order_id: orderId,
        handler: async function (response) {
          try {
            const result = await axios.post("/transactions", {
              campaignId,
              amount,
              message,
              paymentId: response.razorpay_payment_id,
              orderId: response.razorpay_order_id,
              signature: response.razorpay_signature,
              ...(tierId ? { tierId } : {}),
            });
            onSuccess?.(result.data);
          } catch (txErr) {
            onError?.(
              txErr.response?.data?.message ||
                "Payment was captured, but verification failed. Contact support."
            );
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          },
        },
        theme: {
          color: "#16a34a",
        },
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.on("payment.failed", (resp) => {
        onError?.(
          resp?.error?.description || "Payment failed. Please try again."
        );
        setIsProcessing(false);
      });
      paymentObject.open();
    } catch (err) {
      console.error("Error during payment:", err);
      onError?.(
        err.response?.data?.message ||
          "Unable to initiate payment. Please try again."
      );
      setIsProcessing(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handlePayment}
      disabled={isProcessing || disabled}
      className="w-full py-3 px-6 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors"
    >
      {isProcessing
        ? "Preparing Checkout..."
        : `Pay ₹${Number(amount).toLocaleString("en-IN")}`}
    </button>
  );
};

export default RazorpayCheckout;
