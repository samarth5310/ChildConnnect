import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase/client';

const ReportFound = () => {
  const [photo, setPhoto] = useState(null);
  const [currentLocation, setCurrentLocation] = useState('');
  const [description, setDescription] = useState('');
  const [reporterContact, setReporterContact] = useState('');
  const [missingChildren, setMissingChildren] = useState([]);
  const [selectedMissingChildId, setSelectedMissingChildId] = useState('');
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const navigate = useNavigate();

  // Check authentication status
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setAuthLoading(false);

      // If not authenticated, redirect to login with return path
      if (!session) {
        navigate('/login?redirect=/report-found&message=Please login to submit a found child report');
      }
    };

    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session && !authLoading) {
        navigate('/login?redirect=/report-found&message=Please login to submit a found child report');
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  // Fetch missing children from database
  useEffect(() => {
    const fetchMissingChildren = async () => {
      const { data, error } = await supabase
        .from('cases')
        .select('id, name, age, gender, last_seen_location, last_seen_date')
        .in('status', ['missing', 'Pending'])
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching missing children:', error);
      } else {
        setMissingChildren(data || []);
      }
    };

    fetchMissingChildren();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check authentication before submission
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (!currentSession) {
      alert('Please login to submit a found child report.');
      navigate('/login?redirect=/report-found&message=Please login to submit a found child report');
      return;
    }

    setLoading(true);

    if (!photo) {
      alert('Please upload a photo.');
      setLoading(false);
      return;
    }

    try {
      const fileName = `${Date.now()}-${photo.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('case-photos')
        .upload(fileName, photo);

      if (uploadError) {
        alert(uploadError.message);
        setLoading(false);
        return;
      }

      const { data: { publicUrl } } = supabase.storage.from('case-photos').getPublicUrl(fileName);

      // If a missing child is selected, update their existing case
      if (selectedMissingChildId) {
        const { error: updateError } = await supabase
          .from('cases')
          .update({
            photo_url: publicUrl,
            last_seen_location: currentLocation,
            description,
            guardian_contact: reporterContact,
            status: 'found',
          })
          .eq('id', selectedMissingChildId);

        if (updateError) {
          alert(updateError.message);
          setLoading(false);
          return;
        } else {
          alert('Found child report submitted successfully! The case has been updated.');
          navigate('/gallery');
        }
      } else {
        // If no missing child selected, create a new found case
        const { error: insertError } = await supabase.from('cases').insert([
          {
            photo_url: publicUrl,
            last_seen_location: currentLocation,
            description,
            guardian_contact: reporterContact,
            status: 'found',
          },
        ]);

        if (insertError) {
          alert(insertError.message);
          setLoading(false);
          return;
        } else {
          alert('Found child report submitted successfully!');
          navigate('/gallery');
        }
      }
    } catch (error) {
      alert('An error occurred: ' + error.message);
      setLoading(false);
    }
  };

  // Show loading state while checking auth
  if (authLoading) {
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
        <h1 className="text-4xl font-bold mb-4 text-pink text-center">Report a Found Child</h1>
        <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">
            Select Missing Child (Optional)
            <span className="text-xs font-normal text-light-pink/70 ml-2">
              - Select if reporting an existing missing child as found
            </span>
          </label>
          <select
            value={selectedMissingChildId}
            onChange={(e) => setSelectedMissingChildId(e.target.value)}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline glowing-border-input bg-white"
          >
            <option value="">-- Select a missing child (or leave blank for new found report) --</option>
            {missingChildren.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name} {child.age ? `(Age: ${child.age})` : ''} {child.gender ? `- ${child.gender}` : ''} 
                {child.last_seen_location ? ` - Last seen: ${child.last_seen_location}` : ''}
              </option>
            ))}
          </select>
          {selectedMissingChildId && (
            <div className="mt-2 p-3 bg-pink/10 border border-pink/30 rounded text-sm text-light-pink">
              <p className="font-semibold text-pink">Selected Missing Child:</p>
              {(() => {
                const selected = missingChildren.find(c => c.id === selectedMissingChildId);
                return selected ? (
                  <div className="mt-1">
                    <p><strong>Name:</strong> {selected.name}</p>
                    {selected.age && <p><strong>Age:</strong> {selected.age}</p>}
                    {selected.gender && <p><strong>Gender:</strong> {selected.gender}</p>}
                    {selected.last_seen_location && <p><strong>Last Seen Location:</strong> {selected.last_seen_location}</p>}
                    {selected.last_seen_date && <p><strong>Last Seen Date:</strong> {selected.last_seen_date}</p>}
                  </div>
                ) : null;
              })()}
            </div>
          )}
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Photo</label>
          <input type="file" onChange={(e) => setPhoto(e.target.files[0])} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline glowing-border-input" />
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Current Location</label>
          <input type="text" value={currentLocation} onChange={(e) => setCurrentLocation(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline glowing-border-input" />
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline glowing-border-input" />
        </div>
        <div className="mb-4">
          <label className="block text-light-pink text-sm font-bold mb-2">Your Contact (Optional)</label>
          <input type="text" value={reporterContact} onChange={(e) => setReporterContact(e.target.value)} className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline glowing-border-input" />
        </div>
        <button
          className="bg-pink text-dark-blue font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline hover:bg-peach disabled:opacity-50 disabled:cursor-not-allowed"
          type="submit"
          disabled={loading}
        >
          {loading ? 'Submitting...' : selectedMissingChildId ? 'Update Missing Child Status to Found' : 'Submit Report'}
        </button>
      </form>
      </div>
    </div>
  );
};

export default ReportFound;