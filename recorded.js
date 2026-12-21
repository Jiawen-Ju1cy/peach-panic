'use strict';
// These key sequences were recorded under a specific random sequence.
// Only tests inject the seed. All boss logic is shared with live runs.
const engine=require('./engine');
class RecordedGame extends engine.Game{
  constructor(emit,hardcore){super(emit,hardcore,4317);}
}
module.exports={...engine,Game:RecordedGame};
