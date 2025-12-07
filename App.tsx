import React, { useState, useEffect, useRef } from 'react';
import { Upload, X, Loader2, Sparkles, Download, Settings, Heart } from 'lucide-react';
import { CardStyle, WeddingFormData, ValidationErrors, WebhookResponse } from './types';
import { compressImage, fileToBase64, formatBytes, simulateWebhookResponse, generatePlaceholderImage } from './utils';
import { Input } from './components/Input';
import { StyleCard } from './components/StyleCard';

const INITIAL_FORM: WeddingFormData = {
  groomName: '',
  brideName: '',
  weddingDate: '',
  weddingTime: '',
  venue: '',
  brideParents: '',
  groomParents: '',
  userEmail: '',
};

const DEFAULT_WEBHOOK = 'YOUR_WEBHOOK_URL_HERE';

export default function App() {
  // State
  const [formData, setFormData] = useState<WeddingFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [selectedStyle, setSelectedStyle] = useState<CardStyle | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [results, setResults] = useState<WebhookResponse['data'] | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Effects
  useEffect(() => {
    const storedWebhook = localStorage.getItem('webhookURL');
    setWebhookUrl(storedWebhook || DEFAULT_WEBHOOK);
  }, []);

  // Handlers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const saveWebhook = () => {
    localStorage.setItem('webhookURL', webhookUrl);
    setShowSettings(false);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      
      // Basic validation
      if (!['image/jpeg', 'image/png'].includes(selectedFile.type)) {
        alert('Please select a JPG or PNG image.');
        return;
      }
      
      if (selectedFile.size > 10 * 1024 * 1024) { // 10MB
        alert('File size too large (max 10MB).');
        return;
      }

      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      
      // Compress if needed
      if (selectedFile.size > 2 * 1024 * 1024) {
        setIsCompressing(true);
        try {
          // Just a check to ensure it compresses, we don't necessarily replace the file object 
          // but we will use the compressed base64 during submit.
          await compressImage(selectedFile); 
        } catch (err) {
          console.error("Compression warning:", err);
        } finally {
          setIsCompressing(false);
        }
      }
    }
  };

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};
    if (!formData.groomName.trim()) newErrors.groomName = 'Groom name is required';
    if (!formData.brideName.trim()) newErrors.brideName = 'Bride name is required';
    if (!formData.weddingDate.trim()) newErrors.weddingDate = 'Date is required';
    if (!formData.weddingTime.trim()) newErrors.weddingTime = 'Time is required';
    if (!formData.venue.trim()) newErrors.venue = 'Venue is required';
    if (!formData.brideParents.trim()) newErrors.brideParents = "Bride's parents required";
    if (!formData.groomParents.trim()) newErrors.groomParents = "Groom's parents required";
    if (!formData.userEmail.trim()) {
        newErrors.userEmail = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.userEmail)) {
        newErrors.userEmail = 'Invalid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleGenerate = async () => {
    if (!validateForm()) return;
    if (!selectedStyle) {
      alert('Please select a card style.');
      return;
    }
    if (!file) {
      alert('Please upload a couple photo.');
      return;
    }

    setLoading(true);
    setLoadingStep(45); // Start countdown simulation

    try {
      // Prepare payload
      const base64Image = await compressImage(file, 2.2); // Ensure max 2.2MB
      
      const payload = {
        ...formData,
        familyDetails: {
          brideParents: formData.brideParents,
          groomParents: formData.groomParents
        },
        style: selectedStyle,
        couplePhoto: base64Image,
        isPremium
      };

      let response: WebhookResponse;

      if (!webhookUrl || webhookUrl === DEFAULT_WEBHOOK) {
        response = await simulateWebhookResponse(formData.brideName, formData.groomName, selectedStyle, isPremium);
      } else {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Webhook request failed');
        response = await res.json();
      }

      if (response.success) {
        setResults(response.data);
        setTimeout(() => {
            resultsRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      } else {
        alert(response.message || 'Generation failed');
      }

    } catch (error) {
      console.error(error);
      alert('An error occurred during generation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Timer for loading screen
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (loading && loadingStep > 0) {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [loading, loadingStep]);

  return (
    <div className="min-h-screen pb-20 px-4 font-sans text-slate-800">
      <div className="max-w-5xl mx-auto pt-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white flex items-center justify-center text-2xl font-bold shadow-lg shadow-purple-200">
              AW
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 leading-tight">
                AI Wedding Card Generator
              </h1>
              <p className="text-slate-500 font-urdu mt-1">
                مصنوعی ذہانت کے ذریعے خوبصورت شادی کی دعوت نامے تیار کریں
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <button 
               onClick={() => setShowSettings(!showSettings)}
               className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
               aria-label="Settings"
             >
                <Settings size={20} />
             </button>
             <div className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-xl text-sm font-medium border border-indigo-100">
                {isPremium ? 'Premium Plan Active' : 'Free Plan: 3 Designs'}
             </div>
          </div>
        </header>

        {/* Settings Panel */}
        {showSettings && (
          <div className="mb-6 p-4 rounded-xl bg-white border border-slate-200 shadow-sm animate-in fade-in slide-in-from-top-2">
            <label className="block text-sm font-medium text-slate-700 mb-2">Webhook URL Configuration</label>
            <div className="flex gap-2">
              <input 
                type="text" 
                value={webhookUrl} 
                onChange={(e) => setWebhookUrl(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-lg text-sm"
                placeholder={DEFAULT_WEBHOOK}
              />
              <button 
                onClick={saveWebhook}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800"
              >
                Save
              </button>
            </div>
          </div>
        )}

        {/* Main Form Area */}
        <main className={`transition-opacity duration-300 ${loading ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
          <div className="glass-panel p-6 md:p-8 rounded-3xl shadow-xl shadow-slate-200/50">
            
            <div className="grid md:grid-cols-2 gap-8 md:gap-12">
              {/* Left Column: Details */}
              <div className="space-y-5">
                <div className="flex items-center gap-2 mb-2 text-purple-600 font-medium">
                   <Heart size={18} className="fill-purple-600" />
                   <span>Couple Details</span>
                </div>
                
                <Input 
                  name="groomName" 
                  label="Groom Name (دلہا کا نام)" 
                  value={formData.groomName} 
                  onChange={handleInputChange} 
                  error={errors.groomName} 
                  placeholder="e.g. Ali Khan"
                />
                
                <Input 
                  name="brideName" 
                  label="Bride Name (دلہن کا نام)" 
                  value={formData.brideName} 
                  onChange={handleInputChange} 
                  error={errors.brideName}
                  placeholder="e.g. Sara Ahmed"
                />

                <div className="grid grid-cols-2 gap-4">
                  <Input 
                    name="weddingDate" 
                    label="Date (شادی کی تاریخ)" 
                    value={formData.weddingDate} 
                    onChange={handleInputChange} 
                    error={errors.weddingDate}
                    placeholder="15 Feb 2025"
                  />
                  <Input 
                    name="weddingTime" 
                    label="Time (وقت)" 
                    value={formData.weddingTime} 
                    onChange={handleInputChange} 
                    error={errors.weddingTime}
                    placeholder="7:00 PM"
                  />
                </div>

                <Input 
                  name="venue" 
                  label="Venue (مقام)" 
                  value={formData.venue} 
                  onChange={handleInputChange} 
                  error={errors.venue}
                  placeholder="Grand Marquee, Lahore"
                />

                <div className="pt-4 border-t border-slate-100">
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Family Details</h3>
                    <div className="space-y-5">
                        <Input 
                        name="brideParents" 
                        label="Bride's Parents (دلہن کے والدین)" 
                        value={formData.brideParents} 
                        onChange={handleInputChange} 
                        error={errors.brideParents}
                        />
                        <Input 
                        name="groomParents" 
                        label="Groom's Parents (دلہا کے والدین)" 
                        value={formData.groomParents} 
                        onChange={handleInputChange} 
                        error={errors.groomParents}
                        />
                    </div>
                </div>
                 
                 <div className="pt-4 border-t border-slate-100">
                    <Input 
                        name="userEmail" 
                        type="email"
                        label="Your Email (for backup)" 
                        value={formData.userEmail} 
                        onChange={handleInputChange} 
                        error={errors.userEmail}
                        placeholder="you@example.com"
                    />
                 </div>
              </div>

              {/* Right Column: Upload & Style */}
              <div className="space-y-8">
                
                {/* Image Upload */}
                <div>
                   <label className="block text-sm font-semibold text-gray-700 mb-2">
                     Couple Photo
                   </label>
                   <div 
                     className={`relative border-2 border-dashed rounded-2xl transition-all h-64 flex flex-col items-center justify-center text-center p-6 cursor-pointer group overflow-hidden ${
                       file ? 'border-purple-500 bg-purple-50' : 'border-slate-300 hover:border-purple-400 hover:bg-slate-50'
                     }`}
                     onClick={() => fileInputRef.current?.click()}
                   >
                     {previewUrl ? (
                       <>
                         <img src={previewUrl} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-500" />
                         <div className="relative z-10 bg-white/90 backdrop-blur px-4 py-2 rounded-lg shadow-sm">
                           <p className="text-sm font-medium text-slate-800 truncate max-w-[200px]">{file?.name}</p>
                           <p className="text-xs text-slate-500">{file ? formatBytes(file.size) : ''}</p>
                           {isCompressing && <p className="text-xs text-amber-600 mt-1 font-medium">Optimizing...</p>}
                         </div>
                         <button 
                            className="absolute top-3 right-3 p-1.5 bg-white/80 rounded-full hover:bg-white text-slate-600 transition-colors z-20"
                            onClick={(e) => {
                                e.stopPropagation();
                                setFile(null);
                                setPreviewUrl(null);
                            }}
                         >
                            <X size={16} />
                         </button>
                       </>
                     ) : (
                       <>
                         <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                           <Upload size={24} />
                         </div>
                         <p className="font-medium text-slate-700">Click to upload photo</p>
                         <p className="text-sm text-slate-400 mt-1">JPEG or PNG, max 10MB</p>
                       </>
                     )}
                     <input 
                       ref={fileInputRef}
                       type="file" 
                       accept="image/jpeg,image/png" 
                       className="hidden" 
                       onChange={handleFileSelect}
                     />
                   </div>
                </div>

                {/* Styles */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Select Card Style
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <StyleCard 
                      id="traditional"
                      title="Traditional"
                      subtitle="روایتی"
                      description="Royal colors & ornate patterns"
                      emoji="🪔"
                      gradient="bg-gradient-to-r from-red-700 to-amber-500"
                      selected={selectedStyle === 'traditional'}
                      onSelect={setSelectedStyle}
                    />
                    <StyleCard 
                      id="modern"
                      title="Modern"
                      subtitle="جدید"
                      description="Rose gold & floral accents"
                      emoji="✨"
                      gradient="bg-gradient-to-r from-pink-300 to-rose-400"
                      selected={selectedStyle === 'modern'}
                      onSelect={setSelectedStyle}
                    />
                     <StyleCard 
                      id="minimal"
                      title="Minimal"
                      subtitle="سادہ"
                      description="Clean Scandinavian elegance"
                      emoji="🤍"
                      gradient="bg-gradient-to-r from-slate-200 to-slate-400"
                      selected={selectedStyle === 'minimal'}
                      onSelect={setSelectedStyle}
                    />
                  </div>
                </div>

                {/* Premium Toggle */}
                <div 
                   onClick={() => setIsPremium(!isPremium)}
                   className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${
                     isPremium 
                     ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200 ring-1 ring-amber-100' 
                     : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                   }`}
                >
                    <div>
                        <div className="flex items-center gap-2">
                           <span className="font-bold text-slate-800">Premium Features</span>
                           {isPremium && <span className="text-xs bg-amber-400 text-white px-1.5 py-0.5 rounded font-bold">PRO</span>}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">Unlock 10 designs instead of 3 (₹299)</p>
                    </div>
                    <div className={`w-12 h-7 rounded-full relative transition-colors ${isPremium ? 'bg-green-500' : 'bg-slate-300'}`}>
                        <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all shadow-sm ${isPremium ? 'left-6' : 'left-1'}`} />
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4 pt-2">
                    <button 
                       type="button" 
                       onClick={() => {
                          if(confirm('Reset form?')) {
                             setFormData(INITIAL_FORM);
                             setFile(null);
                             setPreviewUrl(null);
                             setResults(null);
                             setSelectedStyle(null);
                             setErrors({});
                          }
                       }}
                       className="px-6 py-3.5 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                        Reset
                    </button>
                    <button 
                       onClick={handleGenerate}
                       disabled={loading}
                       className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-lg shadow-lg shadow-indigo-200 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <>
                               <Loader2 className="animate-spin" />
                               <span>Generating...</span>
                            </>
                        ) : (
                            <>
                               <Sparkles size={20} className="fill-purple-300 text-purple-200" />
                               <span>Generate Cards</span>
                            </>
                        )}
                    </button>
                </div>

              </div>
            </div>
          </div>
        </main>

        {/* Loading Overlay */}
        {loading && (
           <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-md">
              <div className="text-center p-8 max-w-sm animate-pulse">
                  <div className="w-20 h-20 mx-auto border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-6" />
                  <h3 className="text-2xl font-bold text-slate-800 mb-2">Creating Magic...</h3>
                  <p className="text-slate-500 font-urdu mb-4">آپ کے کارڈ تیار ہو رہے ہیں</p>
                  <div className="w-full bg-slate-100 rounded-full h-2 mb-2 overflow-hidden">
                      <div 
                        className="h-full bg-indigo-500 transition-all duration-1000 ease-linear" 
                        style={{ width: `${((45 - loadingStep) / 45) * 100}%` }} 
                      />
                  </div>
                  <p className="text-sm text-slate-400">Est. time remaining: {loadingStep}s</p>
              </div>
           </div>
        )}

        {/* Results Area */}
        {results && (
            <div ref={resultsRef} className="mt-12 animate-in slide-in-from-bottom-10 duration-700">
                <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold text-slate-900 mb-2">✨ Your Wedding Cards are Ready!</h2>
                    <p className="text-slate-500">
                        {results.totalDesigns} unique designs generated for {results.groomName} & {results.brideName}
                    </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {results.designs.map((design, idx) => (
                        <div key={idx} className="bg-white p-4 rounded-2xl shadow-lg border border-slate-100 hover:shadow-xl transition-shadow group">
                            <div className="aspect-[3/2] bg-slate-100 rounded-xl mb-4 overflow-hidden relative">
                                <img 
                                    src={generatePlaceholderImage(results.brideName, results.groomName, design.style, idx)} 
                                    alt={design.designName}
                                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                            </div>
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="font-bold text-slate-800">{design.designName}</h3>
                                    <p className="text-xs text-slate-500 capitalize">{design.style} Style</p>
                                </div>
                                <button 
                                    onClick={() => window.open(design.downloadUrl, '_blank')}
                                    className="p-2.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
                                    title="Download High Res"
                                >
                                    <Download size={20} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {!isPremium && (
                    <div className="mt-12 p-8 rounded-3xl bg-gradient-to-r from-amber-100 to-orange-100 text-amber-900 text-center relative overflow-hidden">
                        <div className="relative z-10">
                            <h3 className="text-2xl font-bold mb-3">Want more exclusive designs?</h3>
                            <p className="mb-6 max-w-lg mx-auto">Upgrade to our Premium plan to unlock 7 additional distinct styles and high-resolution print-ready files.</p>
                            <button 
                                onClick={() => {
                                    setIsPremium(true);
                                    document.documentElement.scrollTop = 0;
                                }}
                                className="px-8 py-3 bg-white text-amber-600 font-bold rounded-xl shadow-md hover:scale-105 transition-transform"
                            >
                                Upgrade for ₹299
                            </button>
                        </div>
                        {/* Decorative circles */}
                        <div className="absolute -top-12 -left-12 w-40 h-40 bg-white/30 rounded-full blur-2xl" />
                        <div className="absolute -bottom-12 -right-12 w-40 h-40 bg-orange-300/20 rounded-full blur-2xl" />
                    </div>
                )}
            </div>
        )}

      </div>
    </div>
  );
}
