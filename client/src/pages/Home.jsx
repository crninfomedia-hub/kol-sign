import { Link } from 'react-router-dom';
import ContractList from '../components/ContractList';

export default function Home() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Contracts</h1>
        <p className="text-gray-500 mt-1">Manage and create your contracts</p>
      </div>
      
      <ContractList />
    </div>
  );
}
