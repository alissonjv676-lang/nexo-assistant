'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const {project}=require('./daily-map');
test('city marker uses the same bounded geographic projection as the bundled map',()=>{const p=project(-28.68,-49.37);assert.ok(Math.abs(p.x-190.65)<.001);assert.ok(Math.abs(p.y-193.4)<.001);assert.equal(project(null,null),null);assert.equal(project(80,-49),null);assert.equal(project(-28,-180),null);});
