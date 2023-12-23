import { useEffect } from 'react';

export const Subjects = () => {
  useEffect(() => {
    //todo
    window.electron.ipcRenderer.sendMessage('fetch-subjects', { limit: 5 });
  }, []);
  window.electron.ipcRenderer.on('fetched-subjects', (arg) => {
    // eslint-disable-next-line no-console
    console.log(arg);
    alert(JSON.stringify(arg));
  });
  return <div>matieres</div>;
};

export default Subjects;
