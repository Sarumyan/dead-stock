import { render } from 'preact';
import './styles/fonts.css';
import './styles/room.css';
import './styles/form.css';
import './styles/papers.css';
import './styles/endings.css';
import * as state from './state';
import * as flow from './room/flow';
import { openOffice } from './db/engine';
import { App } from './room/App';
import { geo, watchMotion, watchWindow } from './room/geo';

watchWindow();
watchMotion();
state.lookForSave();
flow.wire();
render(<App />, document.getElementById('app')!);

openOffice().then(
  (office) => { state.setOffice(office); flow.books.value = 'open'; },
  (error) => { console.error(error); flow.books.value = import.meta.env.MODE === 'room' && location.search.includes('nobooks') ? 'open' : 'stuck'; },
);

if (import.meta.env.MODE === 'room') Object.assign(window, { ds: { state, flow, geo } });
