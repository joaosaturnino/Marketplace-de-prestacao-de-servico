import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Falha inesperada na interface.', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="app-fallback">
        <section>
          <span className="app-fallback-icon"><AlertTriangle size={28} /></span>
          <small>Recuperação do sistema</small>
          <h1>Não foi possível exibir esta tela.</h1>
          <p>Seus dados continuam seguros. Recarregue a interface para tentar novamente.</p>
          <button className="primary" type="button" onClick={() => window.location.reload()}>
            <RotateCcw size={17} /> Recarregar sistema
          </button>
        </section>
      </main>
    );
  }
}
