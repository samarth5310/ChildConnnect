import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase/client';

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

  // Check authentication status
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check authentication before submission
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (!currentSession) {
      alert('Please login to submit a missing child report.');
      navigate('/login?redirect=/report-missing&message=Please login to submit a missing child report');
      return;
    }

    if (!photo) {
      alert('Please upload a photo.');
      return;
    }

    // Auto-calculate priority if not manually set, otherwise use selected priority
    const finalPriority = priority === 'auto' ? calculatePriority() : priority;

    const fileName = `${Date.now()}-${photo.name}`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('case-photos')
      .upload(fileName, photo);

    if (uploadError) {
      alert(uploadError.message);
      return;
    }

    const { data: { publicUrl } } = supabase.storage.from('case-photos').getPublicUrl(fileName);

    const { error: insertError } = await supabase.from('cases').insert([
      {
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
      alert(insertError.message);
    } else {
      alert('Missing child report submitted successfully!');
      navigate('/gallery');
    }
  };

  // Show loading state while checking auth
  if (loading) {
    return (
      <div className="min-h-screen p-4 pt-16 overflow-y-auto flex items-center justify-center">
        <p className="text-light-pink text-xl">Loading...</p>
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
        <h1 className="text-4xl font-bold mb-4 text-pink text-center">Report a Missing Child</h1>
        <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline glowing-border-input" />
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Age</label>
          <input type="number" value={age} onChange={(e) => setAge(e.target.value)} required min="0" className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Gender</label>
          <select value={gender} onChange={(e) => setGender(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline glowing-border-input">
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Photo</label>
          <input type="file" onChange={(e) => setPhoto(e.target.files[0])} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Last Seen Location</label>
          <input type="text" value={lastSeenLocation} onChange={(e) => setLastSeenLocation(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Last Seen Date</label>
          <input type="date" value={lastSeenDate} onChange={(e) => setLastSeenDate(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Guardian Contact</label>
          <input type="text" value={guardianContact} onChange={(e) => setGuardianContact(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" />
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">
            Priority Level
            <span className="text-xs font-normal text-light-pink/70 ml-2">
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
            <p className="mt-2 text-xs text-light-pink/70 italic">
              System will automatically set priority based on age, time missing, and description keywords.
            </p>
          )}
          {priority !== 'auto' && (
            <div className="mt-2 p-2 bg-pink/10 border border-pink/30 rounded text-xs text-light-pink">
              <p className="font-semibold text-pink">Selected Priority: {priority.charAt(0).toUpperCase() + priority.slice(1)}</p>
              <p className="mt-1">
                {priority === 'high' && '🔴 High Priority: Urgent attention required'}
                {priority === 'medium' && '🟡 Medium Priority: Standard processing'}
                {priority === 'low' && '🟢 Low Priority: Routine monitoring'}
              </p>
            </div>
          )}
        </div>
        <button
          className="bg-pink text-dark-blue font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline hover:bg-peach"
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