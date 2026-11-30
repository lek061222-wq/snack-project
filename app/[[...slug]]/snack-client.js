'use client';
import React from 'react';
import {createSnack} from '../../src/snack-ui.mjs';
const SnackApp=createSnack(React);
export default function Snack(){return <SnackApp/>}
