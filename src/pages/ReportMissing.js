import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase/client';
import { useToast } from '../components/ToastProvider';
import { validateMissingReport } from '../utils/validation';

const ReportMissing = () => {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [photo, setPhoto] = useState(null);
  const [lastSeenLocation, setLastSeenLocation] = useState('');
  const [lastSeenDate, setLastSeenDate] = useState('');
  const [description, setDescription] = useState('');
  const [guardianContact, setGuardianContact] = useState('');
  const [priority, setPriority] = useState('medium');
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const toast = useToast();

  // Check authentication status
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setLoading(false);

      // If not authenticated, redirect to login with return path
      if (!session) {
        navigate('/login?redirect=/report-missing&message=Please login to submit a missing child report');
      }
    };

    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session && !loading) {
        navigate('/login?redirect=/report-missing&message=Please login to submit a missing child report');
      }
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  // Auto-prioritization based on criteria
  const calculatePriority = () => {
    // High priority if:
    // - Child is under 10 years old
    // - Missing for more than 24 hours (if date provided)
    // - Location indicates risk area
    
    let calculatedPriority = 'medium';
    
    const ageNum = parseInt(age);
    if (ageNum && ageNum < 10) {
      calculatedPriority = 'high';
    }
    
    if (lastSeenDate) {
      const seenDate = new Date(lastSeenDate);
      const hoursMissing = (new Date() - seenDate) / (1000 * 60 * 60);
      if (hoursMissing > 24) {
        calculatedPriority = 'high';
      } else if (hoursMissing > 12) {
        calculatedPriority = calculatedPriority === 'high' ? 'high' : 'medium';
      }
    }
    
    // Risk keywords in description
    const riskKeywords = ['abduction', 'kidnapped', 'forced', 'threat', 'danger'];
    if (description && riskKeywords.some(keyword => description.toLowerCase().includes(keyword))) {
      calculatedPriority = 'high';
    }
    
    return calculatedPriority;
  };

  const [formErrors, setFormErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check authentication before submission
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (!currentSession) {
      toast.push('Please login to submit a missing child report.', { type: 'error' });
      navigate('/login?redirect=/report-missing&message=Please login to submit a missing child report');
      return;
    }

    const validationErrors = validateMissingReport({
      name,
      age,
      gender,
      photo,
      lastSeenLocation,
      lastSeenDate,
      description,
      guardianContact,
    });

    setFormErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    // Auto-calculate priority if not manually set, otherwise use selected priority
    const finalPriority = priority === 'auto' ? calculatePriority() : priority;

    let publicUrl = null;
    if (photo) {
      const fileName = `${Date.now()}-${photo.name}`;
      const { error: uploadError } = await supabase.storage
        .from('case-photos')
        .upload(fileName, photo);

      if (uploadError) {
        toast.push(uploadError.message, { type: 'error' });
        return;
      }

      const { data } = supabase.storage.from('case-photos').getPublicUrl(fileName);
      publicUrl = data.publicUrl;
    }

    const userId = currentSession.user.id;
    const { error: insertError } = await supabase.from('cases').insert([
      {
        user_id: userId,
        name,
        age,
        gender,
        photo_url: publicUrl,
        last_seen_location: lastSeenLocation,
        last_seen_date: lastSeenDate,
        description,
        guardian_contact: guardianContact,
        status: 'missing',
        priority: finalPriority,
      },
    ]);

    if (insertError) {
      toast.push(insertError.message, { type: 'error' });
    } else {
      toast.push('Missing child report submitted successfully!', { type: 'success' });
      navigate('/gallery');
    }
  };

  // Show loading state while checking auth
  if (loading) {
    return (
      <div className="min-h-screen p-4 pt-16 overflow-y-auto flex items-center justify-center">
        <p className="text-accent text-xl">Loading...</p>
      </div>
    );
  }

  // If not authenticated, show message (will redirect)
  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen p-4 pt-16 overflow-y-auto">
      <div className="mx-auto w-full max-w-lg shadow-lg rounded-lg px-8 pt-6 pb-8 mb-4 border border-gray-700">
        <h1 className="text-4xl font-bold mb-4 text-accent text-center">Report a Missing Child</h1>
        <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-accent text-sm font-bold mb-2">Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline glowing-border-input" />
          {formErrors.name && <p className="text-xs text-red-400 mt-1">{formErrors.name}</p>}
        </div>
        <div className="mb-4">
          <label className="block text-accent text-sm font-bold mb-2">Age</label>
          <input type="number" value={age} onChange={(e) => setAge(e.target.value)} required min="0" className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
          {formErrors.age && <p className="text-xs text-red-400 mt-1">{formErrors.age}</p>}
        </div>
        <div className="mb-4">
          <label className="block text-accent text-sm font-bold mb-2">Gender</label>
          <select value={gender} onChange={(e) => setGender(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline glowing-border-input">
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          {formErrors.gender && <p className="text-xs text-red-400 mt-1">{formErrors.gender}</p>}
        </div>
        <div className="mb-4">
          <label className="block text-accent text-sm font-bold mb-2">Photo</label>
          <input type="file" onChange={(e) => setPhoto(e.target.files[0])} className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
          {formErrors.photo && <p className="text-xs text-red-400 mt-1">{formErrors.photo}</p>}
        </div>
        <div className="mb-4">
          <label className="block text-accent text-sm font-bold mb-2">Last Seen Location</label>
          <input type="text" value={lastSeenLocation} onChange={(e) => setLastSeenLocation(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
          {formErrors.lastSeenLocation && <p className="text-xs text-red-400 mt-1">{formErrors.lastSeenLocation}</p>}
        </div>
        <div className="mb-4">
          <label className="block text-accent text-sm font-bold mb-2">Last Seen Date</label>
          <input type="date" value={lastSeenDate} onChange={(e) => setLastSeenDate(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
          {formErrors.lastSeenDate && <p className="text-xs text-red-400 mt-1">{formErrors.lastSeenDate}</p>}
        </div>
        <div className="mb-4">
          <label className="block text-accent text-sm font-bold mb-2">Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
          {formErrors.description && <p className="text-xs text-red-400 mt-1">{formErrors.description}</p>}
        </div>
        <div className="mb-4">
          <label className="block text-accent text-sm font-bold mb-2">Guardian Contact</label>
          <input type="text" value={guardianContact} onChange={(e) => setGuardianContact(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
          {formErrors.guardianContact && <p className="text-xs text-red-400 mt-1">{formErrors.guardianContact}</p>}
        </div>
        <div className="mb-4">
          <label className="block text-accent text-sm font-bold mb-2">
            Priority Level
            <span className="text-xs font-normal text-accent/70 ml-2">
              (Auto-calculated based on criteria, or select manually)
            </span>
          </label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline glowing-border-input bg-white"
          >
            <option value="auto">Auto (Recommended)</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
          {priority === 'auto' && (
            <p className="mt-2 text-xs text-accent/70 italic">
              System will automatically set priority based on age, time missing, and description keywords.
            </p>
          )}
          {priority !== 'auto' && (
            <div className="mt-2 p-2 bg-accent/10 border border-accent/30 rounded text-xs text-accent">
              <p className="font-semibold text-accent">Selected Priority: {priority.charAt(0).toUpperCase() + priority.slice(1)}</p>
              <p className="mt-1">
                {priority === 'high' && '🔴 High Priority: Urgent attention required'}
                {priority === 'medium' && '🟡 Medium Priority: Standard processing'}
                {priority === 'low' && '🟢 Low Priority: Routine monitoring'}
              </p>
            </div>
          )}
        </div>
        <button
          className="bg-accent text-dark-blue font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline hover:bg-accent"
          type="submit"
        >
          Submit Report
        </button>
      </form>
      </div>
    </div>
  );
};

export default ReportMissing;