import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase/client';
import Card from '../components/Card';

const Home = () => {
  const [recentCases, setRecentCases] = useState([]);
  const [stats, setStats] = useState({ total: 0, resolved: 0 });

  useEffect(() => {
    const fetchRecentCases = async () => {
      const { data, error } = await supabase
        .from('cases')
        .select('*')
        .eq('status', 'missing')
        .order('created_at', { ascending: false })
        .limit(3);

      if (error) {
        console.error('Error fetching recent cases:', error);
      } else {
        setRecentCases(data);
      }
    };

    const fetchStats = async () => {
      const { data, error } = await supabase.from('cases').select('id, status');
      if (error) {
        console.error('Error fetching stats:', error);
      } else {
        const total = data.length;
        const resolved = data.filter(c => c.status === 'Matched' || c.status === 'Closed').length;
        setStats({ total, resolved });
      }
    };

    fetchRecentCases();
    fetchStats();
  }, []);

  return (
    <div className="container mx-auto p-4 pt-24">
      <div className="text-center mb-8">
        <h1 className="text-5xl font-bold mb-4 text-white">Help Us Find Missing Children</h1>
        <p className="text-xl mb-8 text-gray-custom">Every child deserves to be safe. Together, we can make a difference.</p>
        <Link to="/report-missing" className="bg-pink text-dark-blue font-bold py-3 px-6 rounded-full hover:bg-peach">Report a Missing Child</Link>
      </div>

      <div className="mb-8">
        <h2 className="text-3xl font-bold mb-4 text-white">Recent Cases</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recentCases.map(caseData => (
            <Card key={caseData.id} case={caseData} />
          ))}
        </div>
        <div className="text-center mt-4">
          <Link to="/gallery" className="text-blue-500 hover:underline">View All Cases &rarr;</Link>
        </div>
      </div>

      <div className="mb-8">
        <h2 className="text-3xl font-bold mb-4 text-center text-white">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Step 1: Report */}
          <div className="navbar-blur p-6 rounded-lg shadow-lg text-center border border-gray-700 hover:scale-105 transition-transform duration-300 cursor-pointer">
            <div className="text-pink text-6xl mb-4 font-bold">1</div>
            <div className="text-pink text-5xl mb-4">{/* SVG Placeholder for Report */}</div>
            <h3 className="text-2xl font-bold text-white mb-2">Report</h3>
            <p className="text-gray-custom">Submit a detailed report of a missing child through our secure form.</p>
          </div>

          {/* Step 2: Alert */}
          <div className="navbar-blur p-6 rounded-lg shadow-lg text-center border border-gray-700 hover:scale-105 transition-transform duration-300 cursor-pointer">
            <div className="text-pink text-6xl mb-4 font-bold">2</div>
            <div className="text-pink text-5xl mb-4">{/* SVG Placeholder for Alert */}</div>
            <h3 className="text-2xl font-bold text-white mb-2">Alert</h3>
            <p className="text-gray-custom">We instantly alert our network of volunteers and community members.</p>
          </div>

          {/* Step 3: Reunite */}
          <div className="navbar-blur p-6 rounded-lg shadow-lg text-center border border-gray-700 hover:scale-105 transition-transform duration-300 cursor-pointer">
            <div className="text-pink text-6xl mb-4 font-bold">3</div>
            <div className="text-pink text-5xl mb-4">{/* SVG Placeholder for Reunite */}</div>
            <h3 className="text-2xl font-bold text-white mb-2">Reunite</h3>
            <p className="text-gray-custom">With everyone's help, we work to bring every child back home safely.</p>
          </div>
        </div>
      </div>

      <div className="text-center">
        <h2 className="text-3xl font-bold mb-4 text-white">Our Impact</h2>
        <div className="flex justify-center space-x-8">
          <div className="bg-dark-blue shadow-lg rounded-lg p-6">
            <p className="text-4xl font-bold text-pink">{stats.total}</p>
            <p className="text-gray-custom">Total Cases</p>
          </div>
          <div className="bg-dark-blue shadow-lg rounded-lg p-6">
            <p className="text-4xl font-bold text-peach">{stats.resolved}</p>
            <p className="text-gray-custom">Resolved Cases</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;