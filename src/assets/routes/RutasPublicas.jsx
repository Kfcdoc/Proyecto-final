import { useContext } from 'react';
import Contexto from '../../context/Contexto';  
import { Navigate } from 'react-router-dom';


const RutasPublicas = ({children}) => {
    const {usuario} = useContext(Contexto);
    return (!usuario ? <>{children}</> : <Navigate to="/transpilador" />);
}

export default RutasPublicas;
